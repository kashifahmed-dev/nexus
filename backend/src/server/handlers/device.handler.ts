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
import { broadcastDeviceState } from "../../services/websocket/helpers/ws.device.helper.js";
import { Device } from "../../services/websocket/Types/ws.frontend.types.js";
import {
  CheckSudoStatus,
  ClearDeviceRedisState,
  LockDeviceSudo,
  UnlockDeviceSudo,
} from "../../services/auth/sudo.service.js";
import { ValidTools } from "../../AI/Tools/main.tool.js";
import {
  SendOTPEmail,
  ValidateOTP,
} from "../../services/auth/email.service.js";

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

  const device = await prisma.device.findFirst({
    where: { id: deviceId, userId: req.userId! },
    select: { secretHash: true },
  });
  if (!device) {
    await redis.del(`pending_pin:${req.userId!}`);
    return normalResponse(res, 404, {
      success: false,
      msg: "Device not found! Please Pair it again.",
      data: null,
    });
  }

  // Only require the device to be unlocked when resetting an existing PIN
  if (device.secretHash) {
    const checkUnlockState = await CheckSudoStatus(req.userId!, deviceId);
    if (!checkUnlockState.data?.isUnlocked) {
      return normalResponse(res, 403, {
        success: false,
        msg: "Device is Currently Locked , Can't Reset Pin. Please unlock the device",
        data: null,
      });
    }
  }

  if (deviceName) {
    await prisma.device.update({
      where: { id: deviceId, userId: req.userId! },
      data: { deviceName },
    });
  }

  const result = await ResetDeviceSecret(deviceId, req.userId!, String(pin));
  if (result.success) {
    await redis.del(`pending_pin:${req.userId!}`);
    const unlockRes = await UnlockDeviceSudo(req.userId!, deviceId, pin);
    if (
      unlockRes.success &&
      unlockRes.data &&
      "expiresInSeconds" in unlockRes.data
    ) {
      await broadcastDeviceState(req.userId!, deviceId, {
        deviceId,
        isUnlocked: true,
        remainingSeconds: unlockRes.data.expiresInSeconds ?? 0,
        expiresAt: unlockRes.data.expiresAt ?? null,
      });
    }
  }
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
  if (
    unlockResponse.success &&
    unlockResponse.data &&
    "expiresInSeconds" in unlockResponse.data
  ) {
    await broadcastDeviceState(req.userId!, device.id, {
      deviceId: device.id,
      isUnlocked: true,
      remainingSeconds: unlockResponse.data.expiresInSeconds ?? 0,
      expiresAt: unlockResponse.data.expiresAt ?? null,
    });
  }
  return normalResponse(res, isError ? 403 : 200, unlockResponse);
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
  if (lockResponse.success) {
    await broadcastDeviceState(req.userId!, device.id, {
      deviceId: device.id,
      isUnlocked: false,
      remainingSeconds: 0,
      expiresAt: null,
    });
  }
  return normalResponse(res, isError ? 400 : 200, lockResponse);
};

export const sendForgotPinOtpHandler = async (
  req: AuthRequest,
  res: Response,
) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId! },
    select: { email: true },
  });
  if (!user?.email) {
    return normalResponse(res, 404, {
      success: false,
      msg: "User account email not found.",
      data: null,
    });
  }

  const result = await SendOTPEmail(user.email, "reset");
  return normalResponse(res, result.success ? 200 : 400, result);
};

export const resetForgotPinHandler = async (
  req: AuthRequest,
  res: Response,
) => {
  const { deviceId, otp, newPin } = req.body;
  if (!deviceId || !otp || !newPin || String(newPin).length !== 4) {
    return normalResponse(res, 400, {
      success: false,
      msg: "Device ID, 6-digit OTP, and valid 4-digit PIN are required!",
      data: null,
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: req.userId! },
    select: { email: true },
  });
  if (!user?.email) {
    return normalResponse(res, 404, {
      success: false,
      msg: "User account email not found.",
      data: null,
    });
  }

  const otpCheck = await ValidateOTP(user.email, String(otp));
  if (!otpCheck.success) {
    return normalResponse(res, 400, otpCheck);
  }

  const resetResult = await ResetDeviceSecret(
    deviceId,
    req.userId!,
    String(newPin),
  );
  if (!resetResult.success) {
    return normalResponse(res, 400, resetResult);
  }

  await ClearDeviceRedisState(req.userId!, deviceId);
  const unlockResponse = await UnlockDeviceSudo(
    req.userId!,
    deviceId,
    String(newPin),
  );
  if (
    unlockResponse.success &&
    unlockResponse.data &&
    "expiresInSeconds" in unlockResponse.data
  ) {
    await broadcastDeviceState(req.userId!, deviceId, {
      deviceId,
      isUnlocked: true,
      remainingSeconds: unlockResponse.data.expiresInSeconds ?? 0,
      expiresAt: unlockResponse.data.expiresAt ?? null,
    });
  }
  return normalResponse(res, unlockResponse.success ? 200 : 400, {
    ...unlockResponse,
    msg: "Device PIN reset and unlocked successfully!",
  });
};

export const revokeDeviceHandler = async (req: AuthRequest, res: Response) => {
  const deviceId =
    (typeof req.params?.id === "string" ? req.params.id : undefined) ||
    req.body?.deviceId;

  if (!deviceId) {
    return normalResponse(res, 400, {
      success: false,
      msg: "Device ID is required!",
      data: null,
    });
  }

  try {
    const deleted = await prisma.device.deleteMany({
      where: { id: deviceId, userId: req.userId! },
    });

    if (deleted.count === 0) {
      return normalResponse(res, 404, {
        success: false,
        msg: "Device not found or already revoked.",
        data: null,
      });
    }

    await ClearDeviceRedisState(req.userId!, deviceId);
    WebSocketService.kickRevokedDevice(req.userId!, deviceId);

    return normalResponse(res, 200, {
      success: true,
      msg: "Device revoked successfully.",
      data: { deviceId },
    });
  } catch (error: any) {
    console.error("[REVOKE DEVICE ERROR]:", error);
    return normalResponse(res, 500, {
      success: false,
      msg: "Internal server error during device revocation.",
      data: null,
    });
  }
};
type UpdatableDeviceSettings = {
  deviceName?: string;
  disabledTools?: string[];
  system?: string;
};
export const changeDeviceSettingsHandler = async (
  req: AuthRequest,
  res: Response,
) => {
  const {
    deviceId,
    deviceName,
    disabledTools,
    system,
  }: { deviceId?: string } & UpdatableDeviceSettings = req.body;

  if (!deviceId) {
    return normalResponse(res, 400, {
      success: false,
      msg: "Device ID is required!",
      data: null,
    });
  }

  const trimmedName =
    typeof deviceName === "string" ? deviceName.trim() : undefined;
  const trimmedSystem = typeof system === "string" ? system.trim() : undefined;

  if (deviceName !== undefined && !trimmedName) {
    return normalResponse(res, 400, {
      success: false,
      msg: "Device name cannot be empty.",
      data: null,
    });
  }

  if (system !== undefined && !trimmedSystem) {
    return normalResponse(res, 400, {
      success: false,
      msg: "System cannot be empty.",
      data: null,
    });
  }

  if (
    disabledTools !== undefined &&
    (!Array.isArray(disabledTools) ||
      !disabledTools.every((t) => typeof t === "string" && ValidTools.has(t)))
  ) {
    return normalResponse(res, 400, {
      success: false,
      msg: "disabledTools must be an array of strings.",
      data: null,
    });
  }

  try {
    const updateData: UpdatableDeviceSettings = {};
    if (trimmedName) updateData.deviceName = trimmedName;
    if (trimmedSystem) updateData.system = trimmedSystem;
    if (disabledTools !== undefined) {
      updateData.disabledTools = Array.from(new Set(disabledTools));
    }

    if (Object.keys(updateData).length === 0) {
      return normalResponse(res, 400, {
        success: false,
        msg: "No valid settings provided to update.",
        data: null,
      });
    }

    const updated = await prisma.device.updateMany({
      where: { id: deviceId, userId: req.userId! },
      data: updateData,
    });

    if (updated.count === 0) {
      return normalResponse(res, 404, {
        success: false,
        msg: "Device not found.",
        data: null,
      });
    }

    // Sync live in-memory session fields if the companion is online
    const liveDevice = WebSocketService.getDevice(req.userId!, deviceId);
    if (liveDevice) {
      if (updateData.deviceName) liveDevice.deviceName = updateData.deviceName;
      if (updateData.disabledTools !== undefined) {
        liveDevice.disabledTools = updateData.disabledTools;
        WebSocketService.sendToDevice(req.userId!, deviceId, {
          type: "tool_permissions",
          disabledTools: updateData.disabledTools,
        });
      }
    }

    // Broadcast updated list so all open tabs stay in sync
    const devices = await WebSocketService.GetDevices(req.userId!);
    WebSocketService.sendToClient(req.userId!, {
      type: "device_list",
      devices,
    });

    return normalResponse(res, 200, {
      success: true,
      msg: "Device settings updated successfully.",
      data: {
        deviceId,
        ...updateData,
      },
    });
  } catch (error: any) {
    console.error("[DEVICE SETTINGS ERROR]:", error);
    return normalResponse(res, 500, {
      success: false,
      msg: "Internal server error while updating device settings.",
      data: null,
    });
  }
};

export const listDeviceImagesHandler = async (
  req: AuthRequest,
  res: Response,
) => {
  const deviceId =
    typeof req.query.deviceId === "string" ? req.query.deviceId : undefined;
  const cursor =
    typeof req.query.cursor === "string" ? req.query.cursor : undefined;
  const rawLimit = Number(req.query.limit ?? 10);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(Math.trunc(rawLimit), 1), 10)
    : 10;

  try {
    const rows = await prisma.image.findMany({
      where: {
        device: { userId: req.userId! },
        ...(deviceId ? { deviceId } : {}),
        isDeleted: false,
      },
      orderBy: { createdAt: "desc" },
      take: limit + 1,
      ...(cursor ? { cursor: { imageId: cursor }, skip: 1 } : {}),
      select: {
        imageId: true,
        deviceId: true,
        size: true,
        createdAt: true,
        device: {
          select: {
            deviceName: true,
          },
        },
      },
    });

    const hasMore = rows.length > limit;
    const items = (hasMore ? rows.slice(0, limit) : rows).map((r) => ({
      imageId: r.imageId,
      deviceId: r.deviceId,
      deviceName: r.device.deviceName,
      size: r.size,
      createdAt: r.createdAt,
    }));
    const nextCursor = hasMore
      ? (items[items.length - 1]?.imageId ?? null)
      : null;

    return normalResponse(res, 200, {
      success: true,
      msg: "Fetched device images.",
      data: {
        items,
        hasMore,
        nextCursor,
      },
    });
  } catch (error: any) {
    console.error("[LIST IMAGES ERROR]:", error);
    return normalResponse(res, 500, {
      success: false,
      msg: "Failed to fetch device images.",
      data: null,
    });
  }
};
export const deleteDeviceImagesHandler = async (
  req: AuthRequest,
  res: Response,
) => {
  const { deviceId, imageIds }: { deviceId?: string; imageIds?: string[] } =
    req.body;

  // Validate input
  if (!deviceId || !Array.isArray(imageIds) || imageIds.length === 0) {
    return normalResponse(res, 400, {
      success: false,
      msg: "deviceId and non-empty imageIds array are required.",
      data: null,
    });
  }
  if (imageIds.length > 50) {
    return normalResponse(res, 400, {
      success: false,
      msg: "A maximum of 50 images can be deleted at once.",
      data: null,
    });
  }

  try {
    // Check ownership + only allow imageIds that really belong to this device/user
    const rows = await prisma.image.findMany({
      where: {
        deviceId,
        imageId: { in: imageIds },
        device: { userId: req.userId! },
      },
      select: { imageId: true },
    });

    const validIds = rows.map((r) => r.imageId);
    if (validIds.length === 0) {
      return normalResponse(res, 404, {
        success: false,
        msg: "No matching images found for this device.",
        data: null,
      });
    }

    // Tell companion to delete PNG files (also checks online + unlocked!)
    const cmdRes = await WebSocketService.sendCmdRequest(
      req.userId!,
      deviceId,
      {
        action: "delete_images",
        param: { imageIds: validIds },
      },
    );

    // Only hard-delete DB rows if companion succeeded
    if (!cmdRes?.isSuccess) {
      return normalResponse(res, 502, {
        success: false,
        msg: cmdRes?.msg || "Companion failed to delete image files.",
        data: null,
      });
    }

    const deleted = await prisma.image.deleteMany({
      where: { deviceId, imageId: { in: validIds } },
    });

    //  Return deleted IDs so frontend can drop them from state
    return normalResponse(res, 200, {
      success: true,
      msg: `Deleted ${deleted.count} image(s).`,
      data: { deletedIds: validIds, count: deleted.count },
    });
  } catch (error: any) {
    const msg = error?.message || "";
    if (msg.includes("DEVICE LOCKED")) {
      return normalResponse(res, 403, {
        success: false,
        msg: "Device is locked. Unlock it first to delete screenshots.",
        data: null,
      });
    }
    if (msg.includes("DEVICE NOT FOUND") || msg.includes("SERVICE DISABLED")) {
      return normalResponse(res, 503, {
        success: false,
        msg: "Device must be online with service enabled to delete screenshots.",
        data: null,
      });
    }
    console.error("[DELETE DEVICE IMAGES ERROR]:", error);
    return normalResponse(res, 500, {
      success: false,
      msg: "Failed to delete images from device.",
      data: null,
    });
  }
};
export const getDeviceImagesHandler = async (
  req: AuthRequest,
  res: Response,
) => {
  const { deviceId, imageIds }: { deviceId?: string; imageIds?: string[] } =
    req.body;

  if (!deviceId || !Array.isArray(imageIds) || imageIds.length === 0) {
    return normalResponse(res, 400, {
      success: false,
      msg: "deviceId and non-empty imageIds array are required.",
      data: null,
    });
  }

  if (imageIds.length > 10) {
    return normalResponse(res, 400, {
      success: false,
      msg: "A maximum of 10 imageIds can be requested at once.",
      data: null,
    });
  }

  try {
    const ownedDevice = await prisma.device.findFirst({
      where: { id: deviceId, userId: req.userId! },
      select: { id: true },
    });

    if (!ownedDevice) {
      return normalResponse(res, 404, {
        success: false,
        msg: "Device not found.",
        data: null,
      });
    }

    const cmdRes = await WebSocketService.sendCmdRequest(
      req.userId!,
      deviceId,
      {
        action: "get_images",
        param: { imageIds },
      },
    );

    const rawImages: string[] = Array.isArray(cmdRes?.images)
      ? cmdRes.images
      : [];
    const deletedIds: string[] = [];

    const images = imageIds.map((imageId, idx) => {
      const value = rawImages[idx];
      const isDeleted =
        !value ||
        value.startsWith("IMAGE_DELETED") ||
        value.startsWith("CURRUPTED IMAGE_ID");

      if (isDeleted) {
        deletedIds.push(imageId);
        return { imageId, base64: null, isDeleted: true };
      }

      return { imageId, base64: value, isDeleted: false };
    });

    if (deletedIds.length > 0) {
      await prisma.image.updateMany({
        where: { deviceId, imageId: { in: deletedIds } },
        data: { isDeleted: true },
      });
    }

    return normalResponse(res, 200, {
      success: true,
      msg: cmdRes?.msg || "Images fetched.",
      data: { images },
    });
  } catch (error: any) {
    const msg = error?.message || "Failed to fetch images from device.";
    if (msg.includes("DEVICE LOCKED")) {
      return normalResponse(res, 403, {
        success: false,
        msg: "Device is locked. Unlock it first to view screenshots.",
        data: null,
      });
    }
    if (msg.includes("DEVICE NOT FOUND") || msg.includes("SERVICE DISABLED")) {
      return normalResponse(res, 503, {
        success: false,
        msg,
        data: null,
      });
    }
    console.error("[GET DEVICE IMAGES ERROR]:", error);
    return normalResponse(res, 500, {
      success: false,
      msg: "Failed to fetch images from device.",
      data: null,
    });
  }
};
