import bcrypt from "bcrypt";
import { redis } from "../../DB/redis.db.js";
import { prisma } from "../../DB/connect.db.js";
import { env } from "../../../configs/env.config.js";

type ReturnPayload = {
  success: boolean;
  msg: string;
  data: any | null;
};

// 30 Minutes Inactivity Expiration (1800 seconds)
const SUDO_TTL_SECONDS = 30 * 60;

/**
 * 1. Unlock PC control by verifying 4-digit PIN against bcrypt hash in Neon DB.
 * On success, creates a rolling 30-minute Sudo session in Upstash Redis.
 * @param userId
 * @param deviceId
 * @param secret (4-digit PIN)
 */
const UnlockDeviceSudo = async (
  userId: string,
  deviceId: string,
  secret: string,
): Promise<ReturnPayload> => {
  try {
    if (!userId || !deviceId || !secret) {
      throw new Error("User ID, Device ID, and Device PIN are required!");
    }

    // 1. Fetch device record
    const device = await prisma.device.findUnique({
      where: { id: deviceId },
    });

    if (!device || device.userId !== userId) {
      throw new Error("Device not found for this user account!");
    }
    const pepper = env.PEPPER_SECRET || "nexus_secret";
    const hardwareId = device.hardwareId;
    let stringToCompare = `${secret}:${pepper}`;
    stringToCompare = hardwareId
      ? stringToCompare + `${hardwareId}`
      : stringToCompare;
    //Verify PIN with bcrypt
    const isMatch = await bcrypt.compare(stringToCompare, device.secretHash);
    if (!isMatch) {
      throw new Error("Incorrect Device PIN! Please check and try again.");
    }

    // 3. Set 30-minute rolling Sudo session in Redis
    await redis.set(`sudo:${userId}:${deviceId}`, "active", {
      ex: SUDO_TTL_SECONDS,
    });

    return {
      success: true,
      msg: "Device successfully unlocked for 30 minutes!",
      data: {
        deviceId,
        isUnlocked: true,
        expiresInSeconds: SUDO_TTL_SECONDS,
      },
    };
  } catch (error: any) {
    return { success: false, msg: error.message, data: null };
  }
};

/**
 * 2. Check if a device is currently unlocked in Redis and get remaining TTL seconds.
 * @param userId
 * @param deviceId
 */
const CheckSudoStatus = async (
  userId: string,
  deviceId: string,
): Promise<ReturnPayload> => {
  try {
    if (!userId || !deviceId) {
      throw new Error("User ID and Device ID are required!");
    }
    const key = `sudo:${userId}:${deviceId}`;
    const ttl = await redis.ttl(key);
    const isUnlocked = ttl > 0;
    return {
      success: true,
      msg: isUnlocked ? "Device is currently unlocked." : "Device is locked.",
      data: {
        deviceId,
        isUnlocked,
        remainingSeconds: isUnlocked ? ttl : 0,
      },
    };
  } catch (error: any) {
    return { success: false, msg: error.message, data: null };
  }
};
const SUDO_REFRESH_THRESHOLD = 25 * 60;
/**
 * Rolling Refresh (Sliding Window):
 * Extends the 30-minute timer on every active command execution.
 * Returns true if refreshed, false if already expired/locked.
 * @param userId
 * @param deviceId
 */
const TouchSudoSession = async (
  userId: string,
  deviceId: string,
): Promise<boolean> => {
  try {
    if (!userId || !deviceId) return false;
    const key = `sudo:${userId}:${deviceId}`;
    const ttl = await redis.ttl(key);
    if (ttl <= 0) return false;
    if (ttl > SUDO_REFRESH_THRESHOLD) {
      return true;
    }
    await redis.expire(key, SUDO_TTL_SECONDS);
    return false;
  } catch (error: any) {
    console.error("[SUDO SERVICE] Error refreshing session:", error.message);
    return false;
  }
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
      throw new Error("User ID and Device ID are required!");
    }

    await redis.del(`sudo:${userId}:${deviceId}`);

    return {
      success: true,
      msg: "Device locked successfully.",
      data: {
        deviceId,
        isUnlocked: false,
      },
    };
  } catch (error: any) {
    return { success: false, msg: error.message, data: null };
  }
};

export { UnlockDeviceSudo, CheckSudoStatus, TouchSudoSession, LockDeviceSudo };
export type { ReturnPayload };
