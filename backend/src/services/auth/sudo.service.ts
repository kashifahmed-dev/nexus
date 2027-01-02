import bcrypt from "bcrypt";
import { redis } from "../../DB/redis.db.js";
import { prisma } from "../../DB/connect.db.js";
import { env } from "../../../configs/env.config.js";
import { ReturnPayload } from "../../Types/Types.js";
import { AppError } from "../../utils/customErrorClass.js";
import { broadcastDeviceState } from "../websocket/helpers/ws.device.helper.js";

/**
 * Real Params Comes from ENV
 */
const SUDO_TTL_SECONDS = env.SUDO_TTL_SECONDS || 30 * 60;
const SUDO_ABSOLUTE_TTL_SECONDS = env.SUDO_ABSOLUTE_TTL_SECONDS || 2 * 60 * 60;
const PIN_LOCK_SECONDS = env.PIN_LOCK_SECONDS || 2 * 60;
const MAX_PIN_ATTEMPTS = env.MAX_PIN_ATTEMPTS || 2;
const SUDO_REFRESH_THRESHOLD = env.SUDO_REFRESH_THRESHOLD || 25 * 60;

/**
 * Get Keys To Store or Check in Redis DB
 * @param userId
 * @param deviceId
 * @returns
 */
const getSudoKeys = (userId: string, deviceId: string) => ({
  sudoKey: `sudo:${userId}:${deviceId}`,
  failKey: `sudo_fail:${userId}:${deviceId}`,
  lockKey: `sudo_lock:${userId}:${deviceId}`,
});
/**
 * Helper to built the Streing to Hash Or Compare
 * @param secret
 * @param hardwareId
 */
export const builtStringToCompareOrHash = (
  secret: string,
  hardwareId: string | undefined | null = "",
): string => {
  return `${secret}:${env.PEPPER_SECRET || "nexus_secret"}:${hardwareId || ""}`;
};

type UnlockDataType = {
  deviceId: string;
  isUnlocked: boolean;
  expiresAt: number | null;
  expiresInSeconds?: number;
};
type BlockedDataType = {
  blocked: boolean;
  showForgotPin: boolean;
  retryAfterSeconds?: number;
  attemptsLeft: number;
};
/**
 * Unlock PC control by verifying 4-digit PIN against bcrypt hash in Neon DB.
 * On success, creates a rolling 30-minute Sudo session in Upstash Redis.
 * @param userId
 * @param deviceId
 * @param secret (4-digit PIN)
 */
const UnlockDeviceSudo = async (
  userId: string,
  deviceId: string,
  secret: string,
): Promise<ReturnPayload<BlockedDataType | UnlockDataType | null>> => {
  try {
    const { sudoKey, failKey, lockKey } = getSudoKeys(userId, deviceId);

    const status = await CheckSudoStatus(userId, deviceId);
    if (status.data?.isUnlocked) {
      return {
        success: true,
        msg: "Device is already unlocked!",
        data: status.data,
      };
    }
    const lockTtl = await redis.ttl(lockKey);
    if (lockTtl > 0) {
      return {
        success: false,
        msg: `Too many wrong attempts! Try again in ${lockTtl}s or reset PIN.`,
        data: {
          blocked: true,
          showForgotPin: true,
          retryAfterSeconds: lockTtl,
          attemptsLeft: 0,
        },
      };
    }

    //Fetch device & verify ownership
    const device = await prisma.device.findUnique({
      where: { id: deviceId, userId },
    });
    if (!device) {
      throw new AppError({
        errorStatus: "NOT_FOUND",
        message: "Device not found for this user account!",
      });
    }

    // Verify PIN with bcrypt
    const isMatch = await bcrypt.compare(
      builtStringToCompareOrHash(secret, device.hardwareId),
      device.secretHash,
    );

    if (!isMatch) {
      const fails = await redis.incr(failKey);
      if (fails === 1) await redis.expire(failKey, PIN_LOCK_SECONDS);

      if (fails >= MAX_PIN_ATTEMPTS) {
        await redis.set(lockKey, "1", { ex: PIN_LOCK_SECONDS });
        await redis.del(failKey);
        return {
          success: false,
          msg: `${MAX_PIN_ATTEMPTS} wrong PINs! Unlock blocked for ${Math.ceil(PIN_LOCK_SECONDS / 60)} minute(s).`,
          data: {
            blocked: true,
            showForgotPin: true,
            retryAfterSeconds: PIN_LOCK_SECONDS,
            attemptsLeft: 0,
          },
        };
      }

      const attemptsLeft = MAX_PIN_ATTEMPTS - fails;
      return {
        success: false,
        msg: `Incorrect Device PIN! ${attemptsLeft} attempt(s) left.`,
        data: { blocked: false, showForgotPin: fails >= 2, attemptsLeft },
      };
    }

    // 4. Success: Clear failed attempts & start Dual-TTL Sudo session (idle + hard cap)
    const now = Date.now();
    const initialTtl = Math.min(SUDO_TTL_SECONDS, SUDO_ABSOLUTE_TTL_SECONDS);
    const hardExpiresAt = now + SUDO_ABSOLUTE_TTL_SECONDS * 1000;
    const expiresAt = now + initialTtl * 1000;
    await redis.del(failKey, lockKey);
    await redis.set(sudoKey, String(hardExpiresAt), { ex: initialTtl });
    void broadcastDeviceState(userId, deviceId, {
      deviceId,
      isUnlocked: true,
      remainingSeconds: initialTtl,
      expiresAt,
    });
    return {
      success: true,
      msg: `Device unlocked for ${Math.round(initialTtl / 60)}m idle (${Math.round(SUDO_ABSOLUTE_TTL_SECONDS / 60)}m max).`,
      data: {
        deviceId,
        isUnlocked: true,
        expiresInSeconds: initialTtl,
        expiresAt,
      },
    };
  } catch (error: any) {
    throw error;
  }
};

export type DeviceStatusData = {
  deviceId: string;
  isUnlocked: boolean;
  remainingSeconds: number;
  expiresAt: number | null;
};

/**
 * Check if a device is currently unlocked in Redis and get remaining TTL seconds.
 * @param userId
 * @param deviceId
 */
const CheckSudoStatus = async (
  userId: string,
  deviceId: string,
): Promise<ReturnPayload<DeviceStatusData | null>> => {
  try {
    if (!userId || !deviceId) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: "User ID and Device ID are required!",
      });
    }
    const key = `sudo:${userId}:${deviceId}`;
    const ttl = await redis.ttl(key);
    const isUnlocked = ttl > 0;
    const remainingSeconds = isUnlocked ? ttl : 0;
    return {
      success: true,
      msg: isUnlocked ? "Device is currently unlocked." : "Device is locked.",
      data: {
        deviceId,
        isUnlocked,
        remainingSeconds,
        expiresAt: isUnlocked ? Date.now() + remainingSeconds * 1000 : null,
      },
    };
  } catch (error: unknown) {
    if (error instanceof AppError && error.isOperational) {
      return { success: false, msg: error.message, data: null };
    }
    return {
      success: false,
      msg: "Something went wrong, please try again.",
      data: null,
    };
  }
};

/**
 * Rolling Refresh (Sliding Window):
 * Extends the 30-minute timer on every active command execution.
 * Returns { isUnlocked, refreshed, expiresAt }.
 * @param userId
 * @param deviceId
 */
const RefreshSudoSession = async (userId: string, deviceId: string) => {
  const sudoKey = `sudo:${userId}:${deviceId}`;
  const status = await CheckSudoStatus(userId, deviceId);
  if (!status.success || !status.data?.isUnlocked) {
    return { isUnlocked: false, refreshed: false, expiresAt: null };
  }

  const raw = await redis.get<string | number>(sudoKey);
  const now = Date.now();
  const parsedHard = Number(raw);
  const hardExpiresAt =
    Number.isFinite(parsedHard) && parsedHard > 0
      ? parsedHard
      : now + SUDO_ABSOLUTE_TTL_SECONDS * 1000;

  const remainingHardSeconds = Math.floor((hardExpiresAt - now) / 1000);
  if (remainingHardSeconds <= 0) {
    await redis.del(sudoKey);
    return { isUnlocked: false, refreshed: false, expiresAt: null };
  }

  if (status.data.remainingSeconds <= SUDO_REFRESH_THRESHOLD) {
    const nextTtl = Math.min(SUDO_TTL_SECONDS, remainingHardSeconds);
    await redis.set(sudoKey, String(hardExpiresAt), { ex: nextTtl });
    return {
      isUnlocked: true,
      refreshed: true,
      expiresAt: now + nextTtl * 1000,
    };
  }
  return {
    isUnlocked: true,
    refreshed: false,
    expiresAt: status.data.expiresAt,
  };
};

/**
 * Manually lock the device immediately (e.g. user clicks "Lock PC Now")
 * @param userId
 * @param deviceId
 */
const LockDeviceSudo = async (
  userId: string,
  deviceId: string,
): Promise<ReturnPayload> => {
  try {
    if (!userId || !deviceId) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: "User ID and Device ID are required!",
      });
    }

    await redis.del(`sudo:${userId}:${deviceId}`);
    broadcastDeviceState(userId, deviceId, {
      deviceId,
      isUnlocked: false,
      expiresAt: null,
      remainingSeconds: 0,
    });
    return {
      success: true,
      msg: "Device locked successfully.",
      data: {
        deviceId,
        isUnlocked: false,
        expiresAt: null,
      },
    };
  } catch (error: unknown) {
    if (error instanceof AppError && error.isOperational) {
      return { success: false, msg: error.message, data: null };
    }
    return {
      success: false,
      msg: "Something went wrong, please try again.",
      data: null,
    };
  }
};

/**
 * Clear all Redis keys (sudo session, fail counter, lockout) on device revoke or PIN reset.
 */
const ClearDeviceRedisState = async (
  userId: string,
  deviceId: string,
): Promise<void> => {
  const { sudoKey, failKey, lockKey } = getSudoKeys(userId, deviceId);
  await redis.del(sudoKey, failKey, lockKey);
};

export {
  UnlockDeviceSudo,
  CheckSudoStatus,
  RefreshSudoSession,
  LockDeviceSudo,
  ClearDeviceRedisState,
};
export type { ReturnPayload };
