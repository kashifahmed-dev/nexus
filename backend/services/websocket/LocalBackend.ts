import { Types } from "mongoose";
import WebSocket from "ws";
import { UserModel } from "../../db/schema/user-schema.js";
import { WebSocketService } from "./websocket.main.service.js";
import { BaseWSSession } from "./BaseSession.js";
import { PendingRequest } from "./Types.js";
import { untrackDaemonTask } from "../../mcp/mcp-tools.js";

export class ClientDeviceSession extends BaseWSSession {
  public deviceName: string = "";
  public IpAddress: string = "";
  public isService: boolean = false;
  public lastSeenAt: number = Date.now();
  public pendingRequest: PendingRequest | null = null;
  private static readonly RECONNECT_GRACE_MS = 15_000;
  private static readonly IDLE_OFFLINE_DELAY_MS = 3_000;
  private static readonly RECONNECTING_HICCUP_DELAY_MS = 2_000;
  private static readonly READ_ONLY_RETRY_ACTIONS = new Set([
    "capture_screen",
    "system_info",
    "search",
    "search_app",
  ]);
  private static DisconnectionTimer = new Map<string, NodeJS.Timeout | null>();
  private static DisconnectedPending = new Map<string, PendingRequest>();

  public static isReconnecting(deviceId: string): boolean {
    return this.DisconnectedPending.has(deviceId);
  }

  public static clearPendingForDevice(deviceId: string, reason: string) {
    const waiting = this.DisconnectedPending.get(deviceId);
    if (waiting) {
      clearTimeout(waiting.timer);
      this.DisconnectedPending.delete(deviceId);
      waiting.reject(new Error(reason));
    }
    const timer = this.DisconnectionTimer.get(deviceId);
    if (timer) clearTimeout(timer);
    this.DisconnectionTimer.delete(deviceId);
  }

  private isReplaySafeCmd(cmd: any): boolean {
    const action =
      typeof cmd?.action === "string" ? cmd.action.toLowerCase() : "";
    return ClientDeviceSession.READ_ONLY_RETRY_ACTIONS.has(action);
  }

  private recoverPendingRequest(pending: PendingRequest) {
    clearTimeout(pending.timer);
    const canReplay =
      !pending.retried && Boolean(pending.cmd) && this.isReplaySafeCmd(pending.cmd);

    if (!canReplay) {
      pending.reject(
        new Error("Device reconnected during command execution; please retry."),
      );
      return;
    }

    const timeoutMs = pending.timeoutMs ?? 45_000;
    pending.retried = true;
    pending.timer = setTimeout(() => {
      if (this.pendingRequest?.requestId === pending.requestId) {
        this.pendingRequest = null;
        pending.reject(
          new Error(`Command timed out after ${timeoutMs / 1000}s.`),
        );
      }
    }, timeoutMs);

    this.pendingRequest = pending;
    this.send({
      type: "RunCMD",
      cmd: pending.cmd,
      requestId: pending.requestId,
    });
  }
  constructor(
    ws: WebSocket,
    userId: string,
    public deviceId: string,
    options?: {
      deviceName?: string;
      ipAddress?: string;
      isService?: boolean;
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
    let userDevices = WebSocketService.deviceClients.get(this.userId);
    if (!userDevices) {
      userDevices = new Map();
      WebSocketService.deviceClients.set(this.userId, userDevices);
    }
    const existing = userDevices.get(this.deviceId);
    let rescuedPending: PendingRequest | null = null;
    if (existing && existing !== this) {
      if (existing.pendingRequest) {
        rescuedPending = existing.pendingRequest;
        existing.pendingRequest = null;
        clearTimeout(rescuedPending.timer);
      }
      existing.ws.terminate();
    }
    userDevices.set(this.deviceId, this);
    const device_timer = ClientDeviceSession.DisconnectionTimer.get(
      this.deviceId,
    );
    if (device_timer) clearTimeout(device_timer);
    ClientDeviceSession.DisconnectionTimer.delete(this.deviceId);

    const disconnectedPending = ClientDeviceSession.DisconnectedPending.get(
      this.deviceId,
    );
    if (disconnectedPending) {
      ClientDeviceSession.DisconnectedPending.delete(this.deviceId);
    }
    const pendingToRecover = rescuedPending || disconnectedPending || null;

    // Notify user's browser tabs that this device is online
    WebSocketService.sendToClient(this.userId, {
      type: "device_status",
      device: {
        id: this.deviceId,
        deviceName: this.deviceName,
        ipAddress: this.IpAddress,
        userId: this.userId,
        isService: this.isService,
      },
      online: true,
      service: this.isService,
    });

    if (pendingToRecover) {
      this.recoverPendingRequest(pendingToRecover);
    }
  }
  protected override async onMessage(data: any) {
    try {
      this.lastSeenAt = Date.now();
      const parsed = JSON.parse(data.toString());
      const { type } = parsed;
      switch (type) {
        case "ping": {
          if (typeof parsed.service === "boolean") {
            this.isService = parsed.service;
          }
          this.send({ type: "pong" });
          break;
        }
        case "device_status": {
          if (typeof parsed.service === "boolean") {
            this.isService = parsed.service;
          }
          if (parsed.ipAddress) {
            this.IpAddress = parsed.ipAddress;
          }
          // Frontend ko batao ki IP aur Service update ho gaya
          WebSocketService.sendToClient(this.userId, {
            type: "device_status",
            device: {
              id: this.deviceId,
              deviceName: this.deviceName,
              ipAddress: this.IpAddress,
              isService: this.isService,
            },
            online: true,
            service: this.isService,
          });
          break;
        }
        case "revoke-device":
        case "revoke_device": {
          this.revokeDevice();
          break;
        }
        case "cmd_response": {
          try {
            const { requestId, cmdResponse } = parsed;
            const req = this.pendingRequest;
            if (req && req.requestId === requestId) {
              clearTimeout(req.timer);
              req.resolve(cmdResponse);
              this.pendingRequest = null;
            }
          } catch (error: any) {
            const { requestId } = parsed;
            const req = this.pendingRequest;
            if (req && req.requestId === requestId) {
              clearTimeout(req.timer);
              req.reject("Error While cmd Response " + error?.message);
              this.pendingRequest = null;
            }
          }
          break;
        }
        case "cmd_chunk": {
          WebSocketService.sendToClient(this.userId, {
            type: "cmd_chunk",
            taskId: parsed.taskId,
            chunk: parsed.chunk,
          });
          break;
        }
        case "task_finished":
        case "daemon_stopped": {
          if (parsed.taskId) {
            untrackDaemonTask(parsed.taskId);
          }
          WebSocketService.sendToClient(this.userId, {
            type,
            taskId: parsed.taskId,
            exitCode: parsed.exitCode,
            terminalOutput: parsed.terminalOutput,
          });
          // Waiting Promise ko wake-up karo
          const handler = WebSocketService.pendingTasks.get(parsed.taskId);
          if (handler) {
            clearTimeout(handler.timer);
            handler.resolve(parsed);
            WebSocketService.pendingTasks.delete(parsed.taskId);
          }
          break;
        }
        case "task_promoted": {
          WebSocketService.sendToClient(this.userId, {
            type: "task_promoted",
            taskId: parsed.taskId,
            pid: parsed.pid,
            cmd: parsed.cmd,
          });
          break;
        }
        default: {
          console.log("[Device] Unknown message type:", type);
          break;
        }
      }
    } catch (error) {
      console.error("Invalid JSON", error);
    }
  }

  //Custom Functions...

  private async revokeDevice() {
    try {
      const orConditions: any[] = [{ _id: this.deviceId }];
      if (Types.ObjectId.isValid(this.deviceId)) {
        orConditions.push({ _id: new Types.ObjectId(this.deviceId) });
      }
      await UserModel.updateOne(
        { _id: this.userId },
        { $pull: { devices: { $or: orConditions } } },
      );
      this.send({ type: "RevokeResponse" });
      if (this.pendingRequest) {
        const req = this.pendingRequest;
        this.pendingRequest = null;
        clearTimeout(req.timer);
        req.reject(new Error("Device was revoked."));
      }
      ClientDeviceSession.clearPendingForDevice(
        this.deviceId,
        "Device was revoked.",
      );
      WebSocketService.sendToClient(this.userId, {
        type: "device_removed",
        deviceId: this.deviceId,
      });
      setTimeout(() => {
        try {
          this.ws.close(4003, "Device revoked");
        } catch {}
      }, 100);
    } catch (err) {
      console.error("[WS] Error revoking device:", err);
    }
  }
  private emitDeviceStatus(
    online: boolean,
    status: "online" | "offline" | "reconnecting",
  ) {
    WebSocketService.sendToClient(this.userId, {
      type: "device_status",
      device: {
        id: this.deviceId,
        deviceName: this.deviceName,
        ipAddress: this.IpAddress,
        userId: this.userId,
        isService: this.isService,
      },
      online,
      service: this.isService,
      status,
    });
  }

  protected override onClose() {
    const userDevices = WebSocketService.deviceClients.get(this.userId);
    if (userDevices) {
      if (userDevices?.get(this.deviceId) === this) {
        userDevices.delete(this.deviceId);
        const req = this.pendingRequest;
        const hasPending = req !== null;
        if (req) {
          this.pendingRequest = null;
          clearTimeout(req.timer);
          ClientDeviceSession.DisconnectedPending.set(this.deviceId, req);
          req.timer = setTimeout(() => {
            if (
              ClientDeviceSession.DisconnectedPending.get(this.deviceId) === req
            ) {
              ClientDeviceSession.DisconnectedPending.delete(this.deviceId);
              this.emitDeviceStatus(false, "offline");
              req.reject(
                new Error(
                  `Device "${this.deviceName}" lost connection and did not reconnect within 15s.`,
                ),
              );
            }
          }, ClientDeviceSession.RECONNECT_GRACE_MS);
        }
        // Show amber "reconnecting" at 2s while awaiting 15s grace; flip "offline" at 3s when idle
        const statusDelayMs = hasPending
          ? ClientDeviceSession.RECONNECTING_HICCUP_DELAY_MS
          : ClientDeviceSession.IDLE_OFFLINE_DELAY_MS;
        ClientDeviceSession.DisconnectionTimer.set(
          this.deviceId,
          setTimeout(() => {
            ClientDeviceSession.DisconnectionTimer.delete(this.deviceId);
            this.emitDeviceStatus(
              false,
              hasPending ? "reconnecting" : "offline",
            );
          }, statusDelayMs),
        );
      }
      if (userDevices.size === 0) {
        WebSocketService.deviceClients.delete(this.userId);
      }
    }
    //Making aware to write false in the frontend if hte device is get offline

    // console.log(`Device Disconnected (${this.deviceId})`);
  }
}
