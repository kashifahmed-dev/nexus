import WebSocket from "ws";
import { WebSocketService } from "./websocket.main.service.js";
import { BaseWSSession } from "./BaseSession.js";
import { PendingRequest } from "./Types/ws.server.types.js";
import { deviceActionHandler } from "./helpers/ws.device.helper.js";
import {
  deviceClients,
  deviceDisconnectionTimers,
} from "../../stores/ws.store.js";
import { prisma } from "../../DB/connect.db.js";
import { logFail } from "../../../Tests/helper.logs.js";

export class ClientDeviceSession extends BaseWSSession {
  public deviceName: string = "";
  public IpAddress: string = "";
  public isService: boolean = false;
  public disabledTools: string[] = [];
  public lastSeenAt: number = Date.now();
  public pendingRequest: PendingRequest | null = null;
  constructor(
    ws: WebSocket,
    userId: string,
    public deviceId: string,
    options?: {
      deviceName?: string;
      ipAddress?: string;
      isService?: boolean;
      disabledTools?: string[];
    },
  ) {
    super(ws, userId);
    this.isAuthenticated = true;
    if (options?.deviceName) this.deviceName = options.deviceName;
    if (options?.ipAddress) this.IpAddress = options.ipAddress;
    if (typeof options?.isService === "boolean")
      this.isService = options.isService;
    // Register into deviceClients only AFTER deviceId is assigned!
    this.initDevice();
  }
  protected initDevice() {
    let userDevices = deviceClients.get(this.userId);
    if (!userDevices) {
      userDevices = new Map();
      deviceClients.set(this.userId, userDevices);
    }
    const existing = userDevices.get(this.deviceId);
    if (existing && existing !== this) {
      existing.ws.terminate();
    }
    userDevices.set(this.deviceId, this);
    const device_timer = deviceDisconnectionTimers.get(this.deviceId);
    if (device_timer) clearTimeout(device_timer);
    deviceDisconnectionTimers.delete(this.deviceId);
    // Notify user's browser tabs that this device is online
    WebSocketService.sendToClient(this.userId, {
      type: "device_status",
      device: {
        id: this.deviceId,
        deviceName: this.deviceName,
        ipAddress: this.IpAddress,
        service: this.isService,
      },
      online: true,
    });
  }
  protected override async onMessage(data: any) {
    try {
      this.lastSeenAt = Date.now();
      const parsed = JSON.parse(data.toString());

      const handler =
        deviceActionHandler[parsed.type as keyof typeof deviceActionHandler];

      if (!handler) {
        console.log("[Device] Unknown message type:", parsed.type);
        return;
      }

      await handler(this, parsed);
    } catch (error) {
      console.error("[Device] Invalid JSON or message error:", error);
    }
  }
  protected override onClose() {
    const userDevices = deviceClients.get(this.userId);
    if (userDevices) {
      if (userDevices?.get(this.deviceId) === this) {
        userDevices.delete(this.deviceId);
        const req = this.pendingRequest;
        const hasPending = req !== null;
        if (req) {
          clearTimeout(req.timer);
          req.timer = setTimeout(() => {
            if (this.pendingRequest === req) {
              this.pendingRequest = null;
              req.reject(
                new Error(
                  `Device "${this.deviceName}" lost connection and did not reconnect within 3s.`,
                ),
              );
            }
          }, 3000);
        }
        // We have to apply delay to change the status on the frontend with 2 second delay to prevent the status change for the network hickups
        deviceDisconnectionTimers.set(
          this.deviceId,
          setTimeout(async () => {
            const lastSeen = new Date();
            // background update no waiting for to update the last seen at
            try {
              await prisma.device.update({
                where: { id: this.deviceId },
                data: {
                  lastSeen,
                },
              });
            } catch (error) {
              logFail("[WS] Can't able to update the LastSeen Time");
            }
            WebSocketService.sendToClient(this.userId, {
              type: "device_status",
              device: {
                id: this.deviceId,
                deviceName: this.deviceName,
                lastSeen: lastSeen.toISOString(),
                ipAddress: this.IpAddress,
                service: this.isService,
              },
              online: false,
              status: hasPending ? "reconnecting" : "offline",
            });
          }, 2000),
        );
      }
      if (userDevices.size === 0) {
        deviceClients.delete(this.userId);
      }
    }
  }
}
