import { IncomingWSPayload } from "./Types/ws.server.types.js";
import {
  ValidatePairingCode,
  RemovePairingCode,
} from "../auth/pairing_code.service.js";
import { ClientDeviceSession } from "./ws.device.service.js";
import { WebSocketService } from "./websocket.main.service.js";
import { WebSocket } from "ws";
import { generateToken, verifyToken } from "../auth/jwt.service.js";
import { prisma } from "../../DB/connect.db.js";
import { ClientSession } from "./ws.frontend.service.js";
import { deviceClients } from "../../stores/ws.store.js";
import { AuthDevice, sha256HashWithPepper } from "../../DB/Device.db.js";
import crypto from "crypto";
import redis from "../../DB/redis.db.js";

export const registerDevice = async (
  payload: IncomingWSPayload,
  ws: WebSocket,
) => {
  try {
    const codeFromLBE = payload.code || "";
    const deviceName =
      payload.deviceName ||
      (payload as any)?.data?.deviceName ||
      "Nexus Device";
    if (!codeFromLBE) {
      ws.send(
        JSON.stringify({
          type: "PairingFailed",
          message: "Please provide a pairing code.",
        }),
      );
      ws.terminate();
      return;
    }
    const validationResult = await ValidatePairingCode(codeFromLBE);
    if (!validationResult.success || !validationResult.data?.userId) {
      ws.send(
        JSON.stringify({
          type: "PairingFailed",
          message: validationResult.msg,
        }),
      );
      return;
    }
    const userId = validationResult.data.userId;
    const deviceId = crypto.randomUUID();
    const rawToken = generateToken({ userId, deviceId }, "30d");
    const hashToken = sha256HashWithPepper(rawToken || "");

    await prisma.device.create({
      data: {
        id: deviceId,
        deviceName,
        deviceToken: hashToken,
        secretHash: "",
        hardwareId: (payload as any).hardwareId || "PC",
        userId,
      },
    });

    ws.send(
      JSON.stringify({
        type: "PairingSuccess",
        token: rawToken,
        userId,
        deviceId,
      }),
    );
    ws.removeAllListeners("message");
    new ClientDeviceSession(ws, userId, deviceId, { deviceName });
    await RemovePairingCode(codeFromLBE, userId);
    // Broadcast to user's web tabs that machine is now online!
    await redis.set(
      `pending_pin:${userId}`,
      JSON.stringify({ deviceId, deviceName }),
      { ex: 300 },
    );
    WebSocketService.sendToClient(userId, {
      type: "device_paired",
      deviceId,
      deviceName,
    });
    const devices = await WebSocketService.GetDevices(userId);
    WebSocketService.sendToClient(userId, {
      type: "device_list",
      devices,
    });
    console.log(
      `[WS] Device paired successfully: "${deviceName}" for user ${userId}`,
    );
  } catch (error) {
    ws.send(
      JSON.stringify({
        type: "PairingFailed",
        message: "Something Went Wrong",
      }),
    );
  }
};
export const AuthenticateDevice = async (
  payload: IncomingWSPayload,
  ws: WebSocket,
) => {
  const token = payload.token?.replace(/^Bearer\s*/i, "").trim();
  if (!token) {
    ws.send(
      JSON.stringify({
        type: "PairingFailed",
        message: "Invalid Token",
      }),
    );
    return;
  }
  const decoded: any = verifyToken(token);
  if (!decoded.success || !decoded.token_data) {
    ws.send(
      JSON.stringify({
        type: "PairingFailed",
        message: "Invalid or Expired Token",
      }),
    );
    return;
  }

  const userId = (decoded.token_data.userId || decoded.token_data.id) as string;
  const deviceId = decoded.token_data.deviceId as string | undefined;
  if (!deviceId) {
    // Client Tabs...
    ws.removeAllListeners("message");
    new ClientSession(ws, userId);
    return;
  }
  // Client Device...
  let userDevices = deviceClients.get(userId);
  if (!userDevices) {
    userDevices = new Map<string, ClientDeviceSession>();
    deviceClients.set(userId, userDevices);
  }
  const authResult = await AuthDevice(token);
  if (!authResult.success || !authResult.data) {
    ws.send(
      JSON.stringify({
        type: "PairingFailed",
        message: authResult.msg || "Something went wrong!",
      }),
    );
    ws.terminate();
    return;
  }
  const deviceDoc = authResult.data;
  if (!deviceDoc) {
    ws.send(
      JSON.stringify({
        type: "PairingFailed",
        message: "Invalid Device or Revoked",
      }),
    );
    return;
  }
  if (userDevices.has(deviceId)) {
    const oldDevice = userDevices.get(deviceId);
    oldDevice?.ws.terminate();
  }

  const deviceName = deviceDoc.deviceName || "Nexus Device";
  const ipAddress = payload.ipAddress || (payload as any)?.ipAddress || "";
  const isService =
    typeof payload.service === "boolean" ? payload.service : false;
  ws.removeAllListeners("message");
  const disabledTools = deviceDoc.disabledTools;
  new ClientDeviceSession(ws, userId, deviceId, {
    deviceName,
    ipAddress,
    isService,
    disabledTools,
  });
  ws.send(
    JSON.stringify({
      type: "tool_permissions",
      disabledTools,
    }),
  );
};
