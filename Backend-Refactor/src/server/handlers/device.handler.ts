import { Response } from "express";
import { GetUserById } from "../../DB/User.db.js";
import {
  GenerateNewPairingCode,
  GetActivePairingCode,
  StorePairingCode,
} from "../../services/auth/pairing_code.service.js";
import { normalResponse } from "../helpers/response.helper.js";
import { AuthRequest } from "../middlewares/auth/user.auth.js";
import { ResetDeviceSecret } from "../../DB/Device.db.js";
import { prisma } from "../../DB/connect.db.js";
import redis from "../../DB/redis.db.js";
import { WebSocketService } from "../../services/websocket/websocket.main.service.js";
import { Device } from "../../services/websocket/Types/ws.frontend.types.js";
import {
  LockDeviceSudo,
  UnlockDeviceSudo,
} from "../../services/auth/sudo.service.js";

export const checkPairingStatusHandler = async (
  req: AuthRequest,
  res: Response,
) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  const userId = req.userId!;

  const pending = await redis.get<string>(`pending_pin:${userId}`);
  if (pending) {
    const data = typeof pending === "string" ? JSON.parse(pending) : pending;
    return normalResponse(res, 200, {
      success: true,
      msg: "Companion device waiting for PIN setup",
      data: {
        status: "paired",
        deviceId: data.deviceId,
        deviceName: data.deviceName,
      },
    });
  }

  const code = await redis.get<string>(`user:${userId}`);
  if (code) {
    const ttl = await redis.ttl(`user:${userId}`);
    return normalResponse(res, 200, {
      success: true,
      msg: "Active pairing code retrieved from Redis",
      data: {
        status: "waiting",
        code,
        expiresIn: ttl > 0 ? ttl : 0,
      },
    });
  }

  const newCode = GenerateNewPairingCode();
  await StorePairingCode(userId, newCode, 300);
  return normalResponse(res, 200, {
    success: true,
    msg: "New pairing code generated",
    data: {
      status: "waiting",
      code: newCode,
      expiresIn: 300,
    },
  });
};
export const setDevicePinHandler = async (req: AuthRequest, res: Response) => {
  const { deviceId, pin, deviceName } = req.body;
  if (!deviceId || !pin || pin.length !== 4) {
    return normalResponse(res, 400, {
      success: false,
      msg: "Valid 4-digit PIN and Device ID are required!",
      data: null,
    });
  }
  if (deviceName) {
    await prisma.device.update({
      where: { id: deviceId, userId: req.userId! },
      data: { deviceName },
    });
  }
  const result = await ResetDeviceSecret(deviceId, req.userId!, String(pin));
  if (result.success) await redis.del(`pending_pin:${req.userId!}`);
  return normalResponse(res, result.success ? 200 : 400, result);
};
/**
 * **Pairing Code To the Frontend**
 *
 *  `GET` for the First Time Code
 *
 *  `POST` for the Retry
 * @param req
 * @param res
 * @returns
 */
export const getPairingCodeHandler = async (
  req: AuthRequest,
  res: Response,
) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  const userId = req.userId!;
  const isRetry = req.method === "POST";
  if (!isRetry) {
    const active = await GetActivePairingCode(userId);
    if (active.success && active.data?.code) {
      return normalResponse(res, 200, active);
    }
  }
  const newCode = GenerateNewPairingCode();
  const stored = await StorePairingCode(userId, newCode, 300);
  return normalResponse(res, 200, stored);
};

/**
 * List User Deivces on Request
 * @param req
 * @param res
 * @returns
 */
export const listDevicesHandler = async (req: AuthRequest, res: Response) => {
  const devices = await WebSocketService.GetDevices(req.userId!);
  return normalResponse(res, 200, {
    success: true,
    data: devices || [],
    msg: "successfully fetched the Devices of the user",
  });
};

export const unlockDeviceHandler = async (req: AuthRequest, res: Response) => {
  const { device, secretpin }: { device: Device; secretpin: string } = req.body;
  const userDevice = WebSocketService.getDevice(req.userId!, device.id);
  if (!userDevice) {
    return normalResponse(res, 503, {
      data: null,
      msg: "Device is Currently Offline to Unlock",
      success: false,
      error: "DEVICE OFFLINE",
    });
  }
  const unlockResponse = await UnlockDeviceSudo(
    req.userId!,
    device.id,
    secretpin,
  );
  const isError = !unlockResponse.success || !unlockResponse.data;
  return normalResponse(res, isError ? 404 : 200, unlockResponse);
};

export const lockDeviceHandler = async (req: AuthRequest, res: Response) => {
  const { device }: { device?: Device } = req.body;
  if (!device?.id) {
    return normalResponse(res, 400, {
      success: false,
      msg: "Device ID is required!",
      data: null,
    });
  }

  const lockResponse = await LockDeviceSudo(req.userId!, device.id);
  const isError = !lockResponse.success || !lockResponse.data;
  return normalResponse(res, isError ? 400 : 200, lockResponse);
};
