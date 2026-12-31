import { ClientDeviceSession } from "../ws.device.service.js";
import { WebSocketService } from "../websocket.main.service.js";
import { prisma } from "../../../DB/connect.db.js";
import {
  pendingRequestsPerDeviceMap,
  pendingTasks,
} from "../../../stores/ws.store.js";
import {
  CheckSudoStatus,
  DeviceStatusData,
  LockDeviceSudo,
  UnlockDeviceSudo,
} from "../../auth/sudo.service.js";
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
  | "task-promoted"
  | "lock_device"
  | "unlock_device";

const handlePing = (
  clientDevice: ClientDeviceSession,
  payload: WSDevicePingPayload,
) => {
  if (typeof payload.service === "boolean") {
    clientDevice.isService = payload.service;
  }
  clientDevice.send({ type: "pong" });
};

export const broadcastDeviceState = async (
  userId: string,
  deviceId: string,
  sudoState?: DeviceStatusData | null,
) => {
  const device = WebSocketService.getDevice(userId, deviceId);

  let resolvedSudo = sudoState;
  if (resolvedSudo === undefined) {
    try {
      const res = await CheckSudoStatus(userId, deviceId);
      resolvedSudo = res.data;
    } catch {
      resolvedSudo = null;
    }
  }

  if (device && resolvedSudo !== null) {
    WebSocketService.sendToDevice(userId, deviceId, {
      type: "sudo_status",
      sudo_state: resolvedSudo,
    });
  }

  WebSocketService.sendToClient(userId, {
    type: "device_status",
    device: {
      id: deviceId,
      deviceName: device?.deviceName ?? "",
      ipAddress: device?.IpAddress,
      service: device?.isService,
    },
    sudo_state: resolvedSudo,
    disabledTools: device?.disabledTools,
    online: Boolean(device),
  });
};
const handleLockDevice = async (clientDevice: ClientDeviceSession) => {
  await LockDeviceSudo(clientDevice.userId, clientDevice.deviceId);
};
const handleUnlockDevice = async (
  clientDevice: ClientDeviceSession,
  payload: { pin?: string; requestId?: string },
) => {
  const requestId = payload?.requestId;
  const pin = String(payload?.pin || "").trim();
  if (!pin) {
    clientDevice.send({
      type: "unlock_response",
      requestId,
      success: false,
      msg: "PIN is required.",
    });
    return;
  }

  try {
    const res = await UnlockDeviceSudo(
      clientDevice.userId,
      clientDevice.deviceId,
      pin,
    );
    if (res.success && res.data && "expiresInSeconds" in res.data) {
      await broadcastDeviceState(clientDevice.userId, clientDevice.deviceId, {
        deviceId: clientDevice.deviceId,
        isUnlocked: true,
        remainingSeconds: res.data.expiresInSeconds ?? 0,
        expiresAt: res.data.expiresAt ?? null,
      });
    }
    clientDevice.send({
      type: "unlock_response",
      requestId,
      success: Boolean(res.success),
      msg: res.msg || (res.success ? "Device unlocked." : "Invalid PIN."),
      data: res.data ?? null,
    });
  } catch (err: any) {
    clientDevice.send({
      type: "unlock_response",
      requestId,
      success: false,
      msg: err?.message || "Failed to unlock device.",
    });
  }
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
  void broadcastDeviceState(clientDevice.userId, clientDevice.deviceId);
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
  const { requestId, cmdResponse } = payload;
  const deviceReqs = pendingRequestsPerDeviceMap.get(clientDevice.deviceId);
  const req = deviceReqs?.get(requestId);
  if (!deviceReqs || !req) return;

  clearTimeout(req.timer);
  deviceReqs.delete(requestId);
  if (deviceReqs.size === 0) {
    pendingRequestsPerDeviceMap.delete(clientDevice.deviceId);
  }
  try {
    req.resolve(cmdResponse);
  } catch (error: any) {
    req.reject("Error While cmd Response " + error?.message);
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
  lock_device: handleLockDevice,
  unlock_device: handleUnlockDevice,
};
