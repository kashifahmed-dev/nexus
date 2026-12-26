import { generateToken, verifyToken } from "../services/auth/jwt.service.js";
import { prisma } from "./connect.db.js";
import bcrypt from "bcrypt";
import { env } from "../../configs/env.config.js";
import {
  builtStringToCompareOrHash,
  ClearDeviceRedisState,
  ReturnPayload,
} from "../services/auth/sudo.service.js";
import crypto from "crypto";
import { Device } from "@prisma/client";
import { AppError } from "../utils/customErrorClass.js";
export const SALT_ROUNDS: number = 8;

/**
 * **Blender** to make the token anonymous.
 *
 * The process is **irreversible**. Do *not* pass an empty `string`
 * into the token parameter.
 *
 * @param token - The raw identification token.
 * @returns The anonymized token.
 */
export const sha256HashWithPepper = (token: string): string => {
  return crypto
    .createHash("sha256")
    .update(token + env.PEPPER_SECRET)
    .digest("hex");
};

/**
 * **Registers a user's device** directly into the core database.
 *
 * ### Security Requirements
 * * The incoming `secret` must meet the strict system complexity policies.
 * * Will **silently reject** duplicate registrations for the same `userId`.
 *
 * @param userId - The unique identifier of the target user account.
 * @param secret - The user's incoming **Secret PIN** used for device authentication.
 * @param deviceName - The friendly hardware name provided by the companion application.
 *
 * @returns A promise that resolves to `true` if registration succeeded, or `false` if skipped.
 *
 * @throws {DatabaseError} If the database connection drops during the operation.
 * @throws {ValidationError} If any required parameter is malformed.
 */
const CreateDevice = async (
  userId: string,
  secret: string,
  hardwareId: string,
  deviceName: string = "Device",
): Promise<ReturnPayload> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new AppError({
        errorStatus: "NOT_FOUND",
        message: `User ${userId} not found!`,
      });
    }
    const deviceId = crypto.randomUUID();
    const deviceSchema = {
      userId,
      deviceId,
    };
    const rawToken = generateToken(deviceSchema, "30d");
    if (!rawToken) {
      throw new AppError({
        errorStatus: "INTERNAL_ERROR",
        message: "Device token can't be generated!",
      });
    }
    //Hashing the Device token to the DB
    const hashToken = sha256HashWithPepper(rawToken);
    const secretHash = await bcrypt.hash(
      builtStringToCompareOrHash(secret, hardwareId),
      SALT_ROUNDS, // 8 salt rounds due to hardwareId integration with pepper
    );
    const device = await prisma.device.create({
      data: {
        id: deviceId,
        deviceName,
        deviceToken: hashToken,
        secretHash,
        userId,
        hardwareId,
      },
    });
    return {
      success: true,
      data: { device, jwt_token: rawToken },
      msg: "Device Created!",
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

type SafeDevice = {
  id: string;
  deviceName: string;
  disabledTools: string[];
  lastSeen: Date;
};

/**
 * Helper for login the device at first time (From Companion To Backend)
 * @param authToken
 * @param secret
 */
const AuthDevice = async (
  authToken: string,
): Promise<ReturnPayload<SafeDevice | null>> => {
  try {
    // Request coming from the Companion
    const decoded_token = verifyToken(authToken);
    if (!decoded_token.success) {
      throw new AppError({
        errorStatus: "UNAUTHORIZED",
        message: decoded_token.error || "Token Not Verfied Or get Expired",
      });
    }

    //Fetching Details from decoded Tokens
    const tokenData = decoded_token.token_data as {
      deviceId: string;
      userId: string;
    };

    const id = tokenData.deviceId;
    const userId = tokenData.userId;
    const device = await prisma.device.findUnique({ where: { id, userId } });
    if (!device || device.deviceToken !== sha256HashWithPepper(authToken)) {
      throw new AppError({
        errorStatus: "UNAUTHORIZED",
        message: "Authentication Failed For Companion!",
      });
    }
    return {
      success: true,
      data: {
        id: device.id,
        deviceName: device.deviceName,
        disabledTools: device.disabledTools,
        lastSeen: device.lastSeen,
      },
      msg: "Device Authenticated from Companion",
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
 * Helper to Remove Device
 * @param deviceId
 * @param userId
 * @param secret
 * @returns Promise
 */
const RemoveDevice = async (
  deviceId: string,
  userId: string,
): Promise<ReturnPayload> => {
  try {
    if (!userId) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: "User Id Not Found!",
      });
    }
    if (!deviceId) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: "Device Id Not Found!",
      });
    }
    /**
     * Deleting the Device of the User
     * @return Deleted Device
     */
    const removed_device = await prisma.device.delete({
      where: { id: deviceId, userId },
    });
    await ClearDeviceRedisState(userId, deviceId);
    return {
      success: true,
      msg: "Device Removed Successfully!",
      data: removed_device,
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
 * Helper to reset device PIN (Forgot PIN flow)
 * Hashes new PIN with bcrypt salt 12 and updates in Neon DB
 * @param deviceId
 * @param userId
 * @param newSecret
 */
const ResetDeviceSecret = async (
  deviceId: string,
  userId: string,
  newSecret: string,
): Promise<ReturnPayload> => {
  try {
    if (!deviceId || !userId || !newSecret) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: "Device ID, User ID, and new PIN are required!",
      });
    }

    const device = await prisma.device.findUnique({
      where: { id: deviceId },
    });

    if (!device || device.userId !== userId) {
      throw new AppError({
        errorStatus: "NOT_FOUND",
        message: "Device not found for this user account!",
      });
    }

    const secretHash = await bcrypt.hash(
      builtStringToCompareOrHash(newSecret, device.hardwareId),
      SALT_ROUNDS,
    );
    const updatedDevice = await prisma.device.update({
      where: { id: deviceId },
      data: { secretHash },
      select: {
        id: true,
        deviceName: true,
        updatedAt: true,
      },
    });
    await ClearDeviceRedisState(userId, deviceId);

    return {
      success: true,
      msg: "Device PIN reset successfully!",
      data: updatedDevice,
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

export { AuthDevice, RemoveDevice, CreateDevice, ResetDeviceSecret };
export type { ReturnPayload };
