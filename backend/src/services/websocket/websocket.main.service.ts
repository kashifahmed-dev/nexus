import { WebSocket, WebSocketServer } from "ws";
import { Server } from "http";
import { randomUUID } from "crypto";
import { ClientDeviceSession } from "./ws.device.service.js";
import { AuthenticateDevice, registerDevice } from "./Helpers.js";
import { ClientOutboundPayload, Device } from "./Types/ws.frontend.types.js";
import { IncomingWSPayload } from "./Types/ws.server.types.js";
import { verifyToken } from "../auth/jwt.service.js";
import { prisma } from "../../DB/connect.db.js";
import {
  userClients,
  deviceClients,
  pendingTasks,
  pendingRequestsPerDeviceMap,
} from "../../stores/ws.store.js";
import { CheckSudoStatus, RefreshSudoSession } from "../auth/sudo.service.js";
import { DeviceOutboundPayload } from "./Types/ws.device.types.js";
import { classifyCommand, toolApproval } from "../../AI/guards/tool.guard.js";
import { broadcastDeviceState } from "./helpers/ws.device.helper.js";

export class WebSocketService {
  private static wss: WebSocketServer;

  public static init(server: Server) {
    this.wss = new WebSocketServer({ server });
    this.wss.on("connection", (ws: WebSocket) => {
      this.onConnection(ws);
    });
    setInterval(() => {
      this.watchGaurd();
    }, 15000);
  }
  private static watchGaurd() {
    const now = Date.now();
    for (const [userId, userDevices] of deviceClients.entries()) {
      for (const [deviceId, device] of userDevices.entries()) {
        if (
          device.ws.readyState !== WebSocket.OPEN ||
          now - device.lastSeenAt > 30000
        ) {
          device.ws.terminate();
        }
      }
    }
  }

  public static async onInitialMessage(raw: WebSocket.RawData, ws: WebSocket) {
    const payload: IncomingWSPayload = JSON.parse(raw.toString());
    const type = payload.type;
    if (type === "ping") {
      ws.send(JSON.stringify({ type: "pong" }));
      return;
    }
    // console.log("Incoming Request type: ", type);
    if (type === "PairingInit") {
      await registerDevice(payload, ws);
      return;
    } else if (type === "auth") {
      await AuthenticateDevice(payload, ws);
      return;
    }
  }
  private static async onConnection(ws: WebSocket) {
    ws.on("error", (err) => {
      console.error("[WS INITIAL ERROR]:", err.message);
    });
    ws.on("message", (raw: WebSocket.RawData) => {
      this.onInitialMessage(raw, ws).catch((err) => {
        console.error("[WS INITIAL MESSAGE ERROR]:", err);
        if (ws.readyState === WebSocket.OPEN) {
          ws.close(1013, "Temporarily unavailable"); // tells client to retry
        }
      });
    });
  }

  public static async waitForTaskCompletion(
    taskId: string,
    timeoutMs: number = 300000,
  ): Promise<any> {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        pendingTasks.delete(taskId);
        resolve({
          exitCode: 1,
          terminalOutput: "",
          terminalError: `Task ${taskId} timed out after ${Math.round(timeoutMs / 1000)}s`,
        });
      }, timeoutMs);

      pendingTasks.set(taskId, { resolve, reject: () => {}, timer });
    });
  }

  public static async RevokeSelfHandler(req: any, res: any) {
    try {
      const authHeader = req.headers["authorization"];
      const bodyToken = req.body?.deviceToken;
      const rawToken = authHeader || (bodyToken ? `Bearer ${bodyToken}` : null);
      if (!rawToken || !rawToken.startsWith("Bearer ")) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: Token not provided",
        });
      }

      const token = rawToken.substring(7);
      const decodedToken = verifyToken(token);
      if (!decodedToken.success || !decodedToken.token_data) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: Invalid or expired token",
        });
      }

      const userId = (
        decodedToken.token_data.userId || decodedToken.token_data.id
      )?.toString();
      const deviceId = decodedToken.token_data.deviceId?.toString();
      if (!userId || !deviceId) {
        return res.status(400).json({
          success: false,
          message: "Token does not contain user or device identity",
        });
      }

      // Remove device using Prisma
      await prisma.device.deleteMany({
        where: { id: deviceId, userId },
      });

      // Disconnect socket if online
      const userDevices = deviceClients.get(userId);
      const activeSession = userDevices?.get(deviceId);
      if (activeSession) {
        activeSession.send({
          type: "RevokeResponse",
        });
        setTimeout(() => {
          try {
            activeSession.ws.close(4003, "Device revoked self");
          } catch {}
        }, 100);
        userDevices?.delete(deviceId);
      }

      // Notify browser tabs
      WebSocketService.sendToClient(userId, {
        type: "device_removed",
        deviceId,
      });

      return res.status(200).json({
        success: true,
        message: "Device revoked successfully",
      });
    } catch (error: any) {
      console.error("[REVOKE SELF ERROR]:", error);
      return res.status(500).json({
        success: false,
        message: "Internal server error during device revocation",
      });
    }
  }
  // Kick online companion socket and notify browser tabs on revoke
  public static kickRevokedDevice(userId: string, deviceId: string) {
    const userDevices = deviceClients.get(userId);
    const activeSession = userDevices?.get(deviceId);
    if (activeSession) {
      activeSession.send({
        type: "RevokeResponse",
      });
      setTimeout(() => {
        try {
          activeSession.ws.close(4003, "Device revoked by user");
        } catch {}
      }, 100);
      userDevices?.delete(deviceId);
    }

    WebSocketService.sendToClient(userId, {
      type: "device_removed",
      deviceId,
    });
  }

  public static async GetDevices(
    userId: string,
    deviceId?: string,
  ): Promise<Device[]> {
    try {
      const devices = await prisma.device.findMany({
        where: deviceId ? { id: deviceId, userId } : { userId },
      });

      const userOnlineDevices = deviceClients.get(userId);
      return await Promise.all(
        devices.map(async (d) => {
          const liveDevice = userOnlineDevices?.get(d.id);
          const isOnline =
            !!liveDevice && liveDevice.ws.readyState === WebSocket.OPEN;
          const deviceStatus = await CheckSudoStatus(userId, d.id);
          const unlockedUntil = deviceStatus.data?.expiresAt;
          const isUnlocked = deviceStatus.data?.isUnlocked;
          const hasPin = d.secretHash ? true : false;
          return {
            id: d.id,
            deviceName: d.deviceName || "Nexus Device",
            name: d.deviceName || "Nexus Device",
            online: isOnline,
            isConnected: isOnline,
            isUnlocked,
            lastSeen: d.lastSeen.toISOString(),
            unlockedUntil,
            ipAddress: liveDevice?.IpAddress || "",
            service: liveDevice?.isService ?? false,
            disabledTools: d.disabledTools || [],
            hasPin,
          };
        }),
      );
    } catch (err: any) {
      console.error("[GetDevices ERROR]:", err.message);
      return [];
    }
  }
  public static getDevice(
    userId: string,
    deviceId: string,
  ): ClientDeviceSession | null {
    const device = deviceClients.get(userId)?.get(deviceId);
    if (!device || device.ws.readyState !== WebSocket.OPEN) return null;
    return device;
  }

  //Send Requests
  public static sendToDevice(
    userId: string,
    deviceId: string,
    data: DeviceOutboundPayload,
  ): boolean {
    const device = this.getDevice(userId, deviceId);
    if (!device) return false;
    device.send(JSON.stringify(data));
    return true;
  }

  public static sendToClient(userId: string, data: ClientOutboundPayload) {
    const tabs = userClients.get(userId);
    if (!tabs) return;
    const payload = JSON.stringify(data);
    for (const session of tabs) {
      session.send(payload);
    }
  }
  public static async sendCmdRequest(
    userId: string,
    selectedDeviceId: string,
    cmd: any,
    time: number = 45000,
  ): Promise<any> {
    return new Promise<any>(async (resolve, reject) => {
      const selected_device = this.getDevice(userId, selectedDeviceId);
      if (!selected_device) {
        return reject(
          new Error(
            `Selected device (${selectedDeviceId}) is offline or not found, ERROR: DEVICE NOT FOUND`,
          ),
        );
      }
      if (!selected_device.isService) {
        return reject(
          new Error(
            `Selected device (${selectedDeviceId}) is currently disabled to run any action, ERROR: SERVICE DISABLED`,
          ),
        );
      }
      let parsedCmd: any;
      try {
        parsedCmd = typeof cmd === "string" ? JSON.parse(cmd) : cmd;
      } catch {
        return reject(new Error("Invalid command payload, ERROR: INVALID CMD"));
      }

      const action = String(parsedCmd?.action || "");
      const permKeys: string[] = [];
      if (action.startsWith("task_")) {
        permKeys.push("tasks");
      } else if (action === "write_file") {
        const files = parsedCmd?.param?.files ?? parsedCmd?.files;
        if (Array.isArray(files) && files.length > 0) {
          const hasReplace = files.some(
            (f: any) => String(f?.mode || "").toLowerCase() === "replace",
          );
          const hasWrite = files.some(
            (f: any) => String(f?.mode || "").toLowerCase() !== "replace",
          );
          if (hasReplace) permKeys.push("edit_file");
          if (hasWrite) permKeys.push("write_file");
        } else {
          permKeys.push("write_file");
        }
      } else if (action) {
        permKeys.push(action);
      }
      const blockedPerm = permKeys.find((k) =>
        selected_device.disabledTools?.includes(k),
      );
      if (blockedPerm) {
        return reject(
          new Error(
            `Tool '${blockedPerm}' is disabled on this device (${selectedDeviceId}), ERROR: TOOL DISABLED`,
          ),
        );
      }
      if (action === "terminal" || action === "run_command") {
        const commandText = String(
          parsedCmd?.command ?? parsedCmd.param?.command ?? "",
        );
        const decision = classifyCommand(commandText);
        if (!decision.allowed) {
          return reject(
            new Error(
              `BLOCKED BY SECURITY POLICY: ${decision.reason} (Risk: ${decision.risk}), ERROR: COMMAND BLOCKED`,
            ),
          );
        }
      } else if (action && toolApproval[action]?.risk === "blocked") {
        return reject(
          new Error(
            `Tool '${action}' is blocked by security policy, ERROR: TOOL BLOCKED`,
          ),
        );
      }
      const status = await RefreshSudoSession(userId, selectedDeviceId);
      if (!status.isUnlocked) {
        return reject(
          new Error(
            `Selected device (${selectedDeviceId}) is currently locked to perform any actions. Unlock the Device first on the Device Page, ERROR: DEVICE LOCKED`,
          ),
        );
      }
      if (status.refreshed) {
        const remainingSeconds = status.expiresAt
          ? Math.max(0, Math.floor((status.expiresAt - Date.now()) / 1000))
          : 0;
        void broadcastDeviceState(userId, selectedDeviceId, {
          deviceId: selectedDeviceId,
          isUnlocked: true,
          remainingSeconds,
          expiresAt: status.expiresAt,
        });
      }

      const requestId = randomUUID().replaceAll("-", "").slice(0, 10);

      let deviceReqs = pendingRequestsPerDeviceMap.get(selectedDeviceId);
      if (!deviceReqs) {
        deviceReqs = new Map(); // Initializsing maep here for hte device request if not found
        pendingRequestsPerDeviceMap.set(selectedDeviceId, deviceReqs);
      }
      const timer = setTimeout(() => {
        const pending = deviceReqs.get(requestId);
        if (pending) {
          deviceReqs.delete(requestId);
          if (deviceReqs.size === 0) {
            pendingRequestsPerDeviceMap.delete(selectedDeviceId);
          }
          pending.reject(new Error(`Command timed out after ${time / 1000}s.`));
        }
      }, time);

      deviceReqs.set(requestId, {
        requestId,
        resolve,
        reject,
        timer,
        deviceId: selectedDeviceId,
        deviceName: selected_device.deviceName || selectedDeviceId,
      });

      selected_device.send(
        JSON.stringify({
          type: "RunCMD",
          cmd: parsedCmd,
          requestId,
        }),
      );
    });
  }
  public static abortPendingTask(taskId: string) {
    const pending = pendingTasks.get(taskId);
    if (pending) {
      clearTimeout(pending.timer);
      pendingTasks.delete(taskId);
      pending.resolve({
        exitCode: 130, // 130 = SIGINT / Aborted by user
        terminalOutput: "",
        terminalError: "Command execution aborted by user.",
        isAborted: true,
      });
    }
  }
}
