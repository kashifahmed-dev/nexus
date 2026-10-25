import { IncomingWSPayload } from "../../AI/Types.js";
import { removePairingCode, validateCode } from "../pairingcode.service.js";
import { ClientDeviceSession } from "./LocalBackend.js";
import { WebSocketService } from "./websocket.main.service.js";
import { WebSocket } from "ws";
import { Types } from "mongoose";

import { generateToken, verifyToken } from "../jwt.service.js";
import { UserModel } from "../../db/schema/user-schema.js";
import { ClientSessionOutboundPayload } from "./Types.js";
import { ClientSession } from "./Frontend.js";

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
    console.log("Payload for register device: ", payload);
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
    const validationResult: { success: boolean; msg: string; userId: string } =
      await validateCode(codeFromLBE);
    if (!validationResult.success) {
      ws.send(
        JSON.stringify({
          type: "PairingFailed",
          message: validationResult.msg,
        }),
      );
      return;
    }
    const userId = validationResult.userId;
    const deviceId = new Types.ObjectId().toString();
    const deviceToken = generateToken({ userId, deviceId }, "30d");
    await UserModel.findOneAndUpdate(
      { _id: userId },
      {
        $push: {
          devices: {
            _id: deviceId,
            deviceToken,
            deviceName,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        },
      },
    );
    ws.send(
      JSON.stringify({
        type: "PairingSuccess",
        token: deviceToken,
        userId,
        deviceId,
      }),
    );
    ws.removeAllListeners("message");
    new ClientDeviceSession(ws, userId, deviceId, { deviceName });
    // 4. Consume code from Redis so it cannot be reused
    await removePairingCode(codeFromLBE, userId);
    // Broadcast to user's web tabs that machine is now online!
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
  if (!decoded.success || !decoded.token) {
    ws.send(
      JSON.stringify({
        type: "PairingFailed",
        message: "Invalid or Expired Token",
      }),
    );
    return;
  }
  const userId = (decoded.token.userId || decoded.token.id) as string;
  const deviceId = decoded.token.deviceId as string | undefined;
  if (!deviceId) {
    // Client Tabs...
    ws.removeAllListeners("message");
    new ClientSession(ws, userId);
    return;
  }
  // Client Device...
  let userDevices = WebSocketService.deviceClients.get(userId);
  if (!userDevices) {
    WebSocketService.deviceClients.set(
      userId,
      new Map<string, ClientDeviceSession>(),
    );
    userDevices = WebSocketService.deviceClients.get(userId);
  }
  if (userDevices?.has(deviceId)) {
    const oldDevice = userDevices.get(deviceId);
    oldDevice?.ws.terminate();
  }
  const user = await UserModel.findOne({
    _id: userId,
    "devices._id": deviceId,
    "devices.deviceToken": token,
  });
  if (!user) {
    ws.send(
      JSON.stringify({
        type: "PairingFailed",
        message: "Invalid Device or Revoked",
      }),
    );
    return;
  }
  const deviceDoc = user.devices.find((d) => d._id.toString() === deviceId);
  if (!deviceDoc) {
    ws.send(
      JSON.stringify({
        type: "PairingFailed",
        message: "Invalid Device or Revoked (not found)",
      }),
    );
    return;
  }
  const deviceName = deviceDoc?.deviceName || "Nexus Device";
  const ipAddress = payload.ipAddress || (payload as any)?.ipAddress || "";
  const isService =
    typeof payload.service === "boolean" ? payload.service : false;
  ws.removeAllListeners("message");
  new ClientDeviceSession(ws, userId, deviceId, {
    deviceName,
    ipAddress,
    isService,
  });
};
