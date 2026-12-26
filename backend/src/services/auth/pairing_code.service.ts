import redis from "../../DB/redis.db.js";
import { ReturnPayload } from "../../Types/Types.js";
import { AppError } from "../../utils/customErrorClass.js";
// import { ReturnPayload } from "../../Types/Types.js";
/**
 * Generates a clean, human-readable 6-character uppercase pairing code
 * Example: 'A9B2X4'
 */
const GenerateNewPairingCode = (): string => {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
};

/**
 * Store Pairing Code in Redis with 5-minute (300s) TTL
 * Automatically invalidates any previous code the user had.
 * @param userId
 * @param code
 * @param ttlSeconds (default: 300s / 5 minutes)
 */
const StorePairingCode = async (
  userId: string,
  code: string,
  ttlSeconds: number = 300,
): Promise<ReturnPayload> => {
  try {
    if (!userId || !code) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: "User ID and Code are required!",
      });
    }

    // Check if user already has an active pairing code, and delete it first
    const existingCode = await redis.get<string>(`user:${userId}`);
    if (existingCode) {
      await redis.del(`pairing:${existingCode}`);
    }

    // Bi-directional mapping with automatic TTL expiration:
    // user:<userId> -> <code>
    // pairing:<code> -> <userId>
    await redis.set(`user:${userId}`, code, { ex: ttlSeconds });
    await redis.set(`pairing:${code}`, userId, { ex: ttlSeconds });

    return {
      success: true,
      msg: "Pairing code stored successfully!",
      data: { code, expiresIn: ttlSeconds },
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
 * 3. Retrieve currently active pairing code for a user with remaining TTL
 * @param userId
 */
const GetActivePairingCode = async (userId: string): Promise<ReturnPayload> => {
  try {
    if (!userId) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: "User ID is required!",
      });
    }

    const code = await redis.get<string>(`user:${userId}`);
    if (!code) {
      return {
        success: false,
        msg: "No active pairing code found.",
        data: null,
      };
    }

    const ttl = await redis.ttl(`user:${userId}`);

    return {
      success: true,
      msg: "Active pairing code retrieved.",
      data: {
        code,
        expiresIn: ttl > 0 ? ttl : 0,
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
 * 4. Validate code entered by C# Companion PC
 * Returns userId if valid, or error if expired / incorrect.
 * @param code
 */
const ValidatePairingCode = async (code: string): Promise<ReturnPayload> => {
  try {
    if (!code) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: "Pairing code is required!",
      });
    }

    const formattedCode = code.trim().toUpperCase();
    const userId = await redis.get<string>(`pairing:${formattedCode}`);

    if (!userId) {
      return {
        success: false,
        msg: "Pairing code is invalid or has expired! Please request a new one.",
        data: null,
      };
    }

    return {
      success: true,
      msg: "Pairing code valid!",
      data: { userId },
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
 * 5. Remove pairing code once pairing is successful or user cancels
 * @param code
 * @param userId
 */
const RemovePairingCode = async (
  code: string,
  userId?: string,
): Promise<ReturnPayload> => {
  try {
    if (!code) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: "Pairing code is required!",
      });
    }

    const formattedCode = code.trim().toUpperCase();
    await redis.del(`pairing:${formattedCode}`);

    if (userId) {
      await redis.del(`user:${userId}`);
    }

    return {
      success: true,
      msg: "Pairing code removed.",
      data: null,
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

export {
  GenerateNewPairingCode,
  StorePairingCode,
  GetActivePairingCode,
  ValidatePairingCode,
  RemovePairingCode,
};
export type { ReturnPayload };
