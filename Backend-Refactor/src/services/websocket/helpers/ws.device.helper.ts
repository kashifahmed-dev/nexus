import { ClientDeviceSession } from "../ws.device.service.js";
import { WebSocketService } from "../websocket.main.service.js";
import { prisma } from "../../../DB/connect.db.js";
import { pendingTasks } from "../../../stores/ws.store.js";
import {
  WSDevicePingPayload,
  WSDeviceStatusUpdatePayload,
  WSDeviceCmdResponsePayload,
  WSDeviceCmdChunkPayload,
  WSDeviceTaskFinishedPayload,
  WSDeviceTaskPromotedPayload,
} from "../Types/ws.device.types.js";

type DeviceActions =
  | "ping"
  | "device_status"
  | "device-status"
  | "revoke_device"
  | "revoke-device"
  | "cmd_response"
  | "cmd-response"
  | "cmd_chunk"
  | "cmd-chunk"
  | "task_finished"
  | "task-finished"
  | "daemon_stopped"
  | "daemon-stopped"
  | "task_promoted"
  | "task-promoted";

const handlePing = (
  clientDevice: ClientDeviceSession,
  payload: WSDevicePingPayload,
) => {
  if (typeof payload.service === "boolean") {
    clientDevice.isService = payload.service;
  }
  clientDevice.send({ type: "pong" });
};

const handleDeviceStatus = (
  clientDevice: ClientDeviceSession,
  payload: WSDeviceStatusUpdatePayload,
) => {
  if (typeof payload.service === "boolean") {
    clientDevice.isService = payload.service;
  }
  if (payload.ipAddress) {
    clientDevice.IpAddress = payload.ipAddress;
  }
  WebSocketService.sendToClient(clientDevice.userId, {
    type: "device_status",
    device: {
      id: clientDevice.deviceId,
      deviceName: clientDevice.deviceName,
      ipAddress: clientDevice.IpAddress,
      isService: clientDevice.isService,
    },
    online: true,
    service: clientDevice.isService,
  });
};

const handleRevokeDevice = async (clientDevice: ClientDeviceSession) => {
  try {
    await prisma.device.deleteMany({
      where: { id: clientDevice.deviceId, userId: clientDevice.userId },
    });
    clientDevice.send({ type: "RevokeResponse" });
    WebSocketService.sendToClient(clientDevice.userId, {
      type: "device_removed",
      deviceId: clientDevice.deviceId,
    });
    setTimeout(() => {
      try {
        clientDevice.ws.close(4003, "Device revoked");
      } catch {}
    }, 100);
  } catch (err) {
    console.error("[WS] Error revoking device:", err);
  }
};

const handleCmdResponse = (
  clientDevice: ClientDeviceSession,
  payload: WSDeviceCmdResponsePayload,
) => {
  try {
    const { requestId, cmdResponse } = payload;
    const req = clientDevice.pendingRequest;
    if (req && req.requestId === requestId) {
      clearTimeout(req.timer);
      req.resolve(cmdResponse);
      clientDevice.pendingRequest = null;
    }
  } catch (error: any) {
    const { requestId } = payload;
    const req = clientDevice.pendingRequest;
    if (req && req.requestId === requestId) {
      clearTimeout(req.timer);
      req.reject("Error While cmd Response " + error?.message);
      clientDevice.pendingRequest = null;
    }
  }
};

const handleCmdChunk = (
  clientDevice: ClientDeviceSession,
  payload: WSDeviceCmdChunkPayload,
) => {
  WebSocketService.sendToClient(clientDevice.userId, {
    type: "cmd_chunk",
    taskId: payload.taskId,
    chunk: payload.chunk,
  });
};

const handleTaskFinished = (
  clientDevice: ClientDeviceSession,
  payload: WSDeviceTaskFinishedPayload,
) => {
  const eventType =
    payload.type === "daemon_stopped" ? "daemon_stopped" : "task_finished";

  WebSocketService.sendToClient(clientDevice.userId, {
    type: eventType,
    taskId: payload.taskId,
    exitCode: payload.exitCode,
    terminalOutput: payload.terminalOutput,
  });

  const handler = pendingTasks.get(payload.taskId);
  if (handler) {
    clearTimeout(handler.timer);
    handler.resolve(payload);
    pendingTasks.delete(payload.taskId);
  }
};

const handleTaskPromotion = (
  clientDevice: ClientDeviceSession,
  payload: WSDeviceTaskPromotedPayload,
) => {
  WebSocketService.sendToClient(clientDevice.userId, {
    type: "task_promoted",
    taskId: payload.taskId,
    pid: payload.pid,
    cmd: payload.cmd,
  });
};

export const deviceActionHandler: Record<
  DeviceActions,
  (clientDevice: ClientDeviceSession, payload: any) => Promise<void> | void
> = {
  ping: handlePing,
  device_status: handleDeviceStatus,
  "device-status": handleDeviceStatus,
  revoke_device: handleRevokeDevice,
  "revoke-device": handleRevokeDevice,
  cmd_response: handleCmdResponse,
  "cmd-response": handleCmdResponse,
  cmd_chunk: handleCmdChunk,
  "cmd-chunk": handleCmdChunk,
  task_finished: handleTaskFinished,
  "task-finished": handleTaskFinished,
  daemon_stopped: handleTaskFinished,
  "daemon-stopped": handleTaskFinished,
  task_promoted: handleTaskPromotion,
  "task-promoted": handleTaskPromotion,
};
