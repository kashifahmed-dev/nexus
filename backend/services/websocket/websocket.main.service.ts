import { WebSocket, WebSocketServer } from "ws";
import { Server } from "http";
import {
  ActiveSessions,
  ClientSessionOutboundPayload,
  ClientTabs,
  PendingRequest,
  PendingTask,
} from "./Types.js";
import { verifyToken } from "../jwt.service.js";
import { IncomingWSPayload } from "../../AI/Types.js";
import { UserModel } from "../../db/schema/user-schema.js";
import { randomUUID } from "crypto";
import { Types } from "mongoose";
import { ClientDeviceSession } from "./LocalBackend.js";
import { AuthenticateDevice, registerDevice } from "./Helpers.js";

export class WebSocketService {
  private static wss: WebSocketServer;
  public static activeSessions = new Map<string, ActiveSessions>();

  public static userClients = new Map<string, ClientTabs>();
  public static deviceClients = new Map<
    string,
    Map<string, ClientDeviceSession>
  >();

  public static pendingTasks = new Map<string, PendingTask>();
  public static pendingRequest = new Map<string, PendingRequest>();
  public static init(server: Server) {
    this.wss = new WebSocketServer({ server });
    this.wss.on("connection", (ws: WebSocket) => {
      this.onConnection(ws);
    });
    setInterval(() => {
      this.watchGaurd();
    }, 30000);
  }
  private static watchGaurd() {
    const now = Date.now();
    for (const [userId, userDevices] of this.deviceClients.entries()) {
      for (const [deviceId, device] of userDevices.entries()) {
        // Line 43
        if (now - device.lastSeenAt > 60000) {
          //  40000 ko 60000 kar do (6 missed pings ka buffer)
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
    ws.on("message", (raw: WebSocket.RawData) => {
      this.onInitialMessage(raw, ws);
    });
  }

  public static async waitForTaskCompletion(
    taskId: string,
    timeoutMs: number = 300000,
  ): Promise<any> {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pendingTasks.delete(taskId);
        resolve({
          exitCode: 1,
          terminalOutput: "",
          terminalError: `Task ${taskId} timed out after ${Math.round(timeoutMs / 1000)}s`,
        });
      }, timeoutMs);

      this.pendingTasks.set(taskId, { resolve, reject: () => {}, timer });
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
      const decodedToken: any = verifyToken(token);
      if (!decodedToken.success || !decodedToken.token) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: Invalid or expired token",
        });
      }

      const userId = (
        decodedToken.token.userId || decodedToken.token.id
      )?.toString();
      const deviceId = decodedToken.token.deviceId?.toString();
      if (!userId || !deviceId) {
        return res.status(400).json({
          success: false,
          message: "Token does not contain user or device identity",
        });
      }

      // 1. Remove from MongoDB with ObjectId + token support
      const orConditions: any[] = [{ _id: deviceId }, { deviceToken: token }];
      if (Types.ObjectId.isValid(deviceId)) {
        orConditions.push({ _id: new Types.ObjectId(deviceId) });
      }

      const result = await UserModel.updateOne(
        { _id: userId },
        { $pull: { devices: { $or: orConditions } } },
      );

      // Fallback: document find and pull if $pull did not match
      if (result.modifiedCount === 0) {
        const user = await UserModel.findById(userId);
        if (user && user.devices) {
          const prevLen = user.devices.length;
          user.devices = (user.devices as any).filter(
            (d: any) =>
              d._id?.toString() !== deviceId && d.deviceToken !== token,
          );
          if (user.devices.length < prevLen) {
            await user.save();
          }
        }
      }

      // 2. Disconnect socket if online
      const userDevices = WebSocketService.deviceClients.get(userId);
      const activeSession = userDevices?.get(deviceId);
      if (activeSession) {
        activeSession.send({
          type: "RevokeResponse",
          message: "Device has been revoked",
        });
        setTimeout(() => {
          try {
            activeSession.ws.close(4003, "Device revoked self");
          } catch {}
        }, 100);
        userDevices?.delete(deviceId);
      }

      // 3. Notify browser tabs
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

  public static async RevokeDeviceHandler(req: any, res: any) {
    const userId: string = req.userId ? req.userId.toString() : "";
    const { deviceId } = req.params;

    if (!userId || !deviceId) {
      return res.status(400).json({
        success: false,
        message: "Missing userId or deviceId",
      });
    }

    try {
      const orConditions: any[] = [
        { _id: deviceId },
        { deviceToken: deviceId },
      ];
      if (Types.ObjectId.isValid(deviceId)) {
        orConditions.push({ _id: new Types.ObjectId(deviceId) });
      }

      // 1. Remove device from MongoDB user document
      let result = await UserModel.updateOne(
        { _id: userId },
        { $pull: { devices: { $or: orConditions } } },
      );

      // Fallback: document find and pull if $pull did not match
      if (result.modifiedCount === 0) {
        const user = await UserModel.findById(userId);
        if (user && user.devices) {
          const prevLen = user.devices.length;
          user.devices = (user.devices as any).filter(
            (d: any) =>
              d._id?.toString() !== deviceId && d.deviceToken !== deviceId,
          );
          if (user.devices.length < prevLen) {
            await user.save();
            result = { modifiedCount: 1 } as any;
          }
        }
      }

      // 2. Disconnect socket if the companion is currently connected
      const userDevices = WebSocketService.deviceClients.get(userId);
      const activeSession = userDevices?.get(deviceId);
      if (activeSession) {
        activeSession.send({
          type: "RevokeResponse",
          message: "Device has been revoked",
        });
        setTimeout(() => {
          try {
            activeSession.ws.close(4003, "Device revoked by user");
          } catch {}
        }, 100);
        userDevices?.delete(deviceId);
      }

      // 3. Notify all open browser tabs to remove the device from UI
      WebSocketService.sendToClient(userId, {
        type: "device_removed",
        deviceId,
      });

      return res.status(200).json({
        success: true,
        message:
          result.modifiedCount > 0
            ? "Device revoked successfully"
            : "Device was already removed from database",
      });
    } catch (error: any) {
      console.error("[REVOKE DEVICE ERROR]:", error);
      return res.status(500).json({
        success: false,
        message: "Internal server error during device revocation",
      });
    }
  }

  public static async GetDevices(userId: string, deviceId?: string) {
    try {
      const user = await UserModel.findById(userId);
      if (!user || !user.devices) return [];

      const userOnlineDevices = this.deviceClients.get(userId);

      const devicesList = user.devices.map((d: any) => {
        const devIdStr = d._id.toString();
        const liveDevice = userOnlineDevices?.get(devIdStr);
        const isOnline =
          !!liveDevice && liveDevice.ws.readyState === WebSocket.OPEN;

        return {
          id: devIdStr,
          deviceName: d.deviceName || "Nexus Device",
          name: d.deviceName || "Nexus Device",
          online: isOnline,
          isConnected: isOnline,
          ipAddress: liveDevice?.IpAddress || "",
          service: liveDevice?.isService ?? false,
        };
      });

      if (deviceId) {
        return devicesList.filter((d: any) => d.id === deviceId);
      }
      return devicesList;
    } catch (err) {
      console.error("[GetDevices ERROR]:", err);
      return [];
    }
  }
  public static getDevice(
    userId: string,
    deviceId: string,
  ): ClientDeviceSession | null {
    const device = this.deviceClients.get(userId)?.get(deviceId);
    if (!device || device.ws.readyState !== WebSocket.OPEN) return null;
    return device;
  }

  //Send Requests
  public static sendToDevice(
    userId: string,
    deviceId: string,
    data: any,
  ): boolean {
    const device = this.getDevice(userId, deviceId);
    if (!device) return false;
    device.send(JSON.stringify(data));
    return true;
  }

  public static sendToClient(
    userId: string,
    data: ClientSessionOutboundPayload,
  ) {
    const tabs = this.userClients.get(userId);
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
    time: number = 45_000,
  ): Promise<any> {
    return new Promise<any>((resolve, reject) => {
      const selected_device = this.getDevice(userId, selectedDeviceId);
      if (!selected_device) {
        const msg = ClientDeviceSession.isReconnecting(selectedDeviceId)
          ? `Selected device (${selectedDeviceId}) is reconnecting; please retry in a few seconds.`
          : `Selected device (${selectedDeviceId}) is offline or not found.`;
        return reject(new Error(msg));
      }

      if (selected_device.pendingRequest) {
        return reject(
          new Error(
            `Device "${selected_device.deviceName || selectedDeviceId}" is busy with another command. Please retry shortly.`,
          ),
        );
      }

      const requestId = randomUUID().replaceAll("-", "").slice(0, 10);
      const parsedCmd = typeof cmd === "string" ? JSON.parse(cmd) : cmd;

      const timer = setTimeout(() => {
        if (selected_device.pendingRequest?.requestId === requestId) {
          selected_device.pendingRequest.reject(
            new Error(`Command timed out after ${time / 1000}s.`),
          );
          selected_device.pendingRequest = null;
        }
      }, time);

      selected_device.pendingRequest = {
        requestId,
        resolve,
        reject,
        timer,
        deviceId: selectedDeviceId,
        deviceName: selected_device.deviceName || selectedDeviceId,
        cmd: parsedCmd,
        timeoutMs: time,
        retried: false,
      };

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
    const pending = this.pendingTasks.get(taskId);
    if (pending) {
      clearTimeout(pending.timer);
      this.pendingTasks.delete(taskId);
      pending.resolve({
        exitCode: 130, // 130 = SIGINT / Aborted by user
        terminalOutput: "",
        terminalError: "Command execution aborted by user.",
        isAborted: true,
      });
    }
  }
}

export const revokeDeviceHandler = (req: any, res: any) =>
  WebSocketService.RevokeDeviceHandler(req, res);
export const revokeSelfHandler = (req: any, res: any) =>
  WebSocketService.RevokeSelfHandler(req, res);
