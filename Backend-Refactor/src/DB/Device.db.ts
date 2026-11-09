import { Return } from "@prisma/client/runtime/client";
import { generateToken, verifyToken } from "../services/auth/jwt.service.js";
import { prisma } from "./connect.db.js";
import bcrypt from "bcrypt";
import { env } from "../../configs/env.config.js";

type ReturnPayload = {
  success: boolean;
  msg: string;
  data: any | null;
};

/**
 * Register the Device in DB
 * @param userId
 * @param secret
 * @param deviceName
 * @returns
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
    if (!user) throw new Error(`User ${userId} not found!`);
    const deviceId = crypto.randomUUID();
    const deviceSchema = {
      userId,
      deviceId,
    };
    const deviceToken = generateToken(deviceSchema, "30d");
    if (!deviceToken) throw new Error("Device token can't be generated!");
    const pepper = env.PEPPER_SECRET || "nexus_secret";
    const toHash = `${secret}:${pepper}`;
    const stringToHash = hardwareId ? toHash + `:${hardwareId}` : toHash;
    const secretHash = await bcrypt.hash(stringToHash, 12); // Salt rounds = 12
    const device = await prisma.device.create({
      data: {
        id: deviceId,
        deviceName,
        deviceToken,
        secretHash,
        userId,
      },
    });
    return {
      success: true,
      data: { device, jwt_token: deviceToken },
      msg: "Device Created!",
    };
  } catch (error: any) {
    return { success: false, msg: error.message, data: null };
  }
};

/**
 * Unlock the Device using device Secret (When Frontend wanted to Access the device),
 * Note: not for the MCP server
 * @param devicId
 * @param userId
 * @param secret
 * @return {Promise<ReturnPayload>}
 */
const UnlockDevice = async (
  devicId: string,
  userId: string,
  secret: string,
): Promise<ReturnPayload> => {
  try {
    // Direct Fetch the device from the DB with userId
    // (if the user deleted the device from companion side the device couuld be present)
    // MAIN: Check Redis first for already Unlocked Device
    const device = await prisma.device.findUnique({
      where: { id: devicId, userId },
    });
    if (!device) throw new Error("Device not found with corresponding User");
    const secretHash = device.secretHash;
    const isMatch = await bcrypt.compare(secret, secretHash);
    if (!isMatch)
      throw new Error(
        "Secret Did not match try again , or try Forget Device Secret",
      );

    // Add unlocked Device in Redis here ...
    return { success: true, data: { device }, msg: "Device Unlocked for 1h" };
  } catch (error: any) {
    return { success: false, data: null, msg: error.message };
  }
};

/**
 * Helper for login the device at first time (From Companion To Backend)
 * @param authToken
 * @param secret
 */
const AuthDevice = async (authToken: string): Promise<ReturnPayload> => {
  try {
    // Request coming from the Companion
    const decoded_token = verifyToken(authToken);
    if (!decoded_token.success) {
      throw new Error(
        decoded_token.error || "Token Not Verfied Or get Expired",
      );
    }

    //Fetching Details from decoded Tokens
    const tokenData = decoded_token.token_data as {
      deviceId: string;
      userId: string;
    };

    const id = tokenData.deviceId;
    const userId = tokenData.userId;
    const device = await prisma.device.findUnique({ where: { id, userId } });
    if (!device) throw new Error("Device not found corresponding to the user!");
    return {
      success: true,
      data: { device },
      msg: "Device Authenticated from Companion",
    };
  } catch (error: any) {
    return { success: false, msg: error.message, data: null };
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
  secret: string,
): Promise<ReturnPayload> => {
  try {
    if (!userId) throw new Error("User Id Not Found!");
    if (!deviceId) throw new Error("Device Id Not Found!");
    /**
     * User From DB
     */
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not Found!");
    /**
     * Getting the Device From DB
     */
    const device = await prisma.device.findUnique({
      where: { id: deviceId, userId },
    });
    if (!device) throw new Error("Device not found for the User!");

    const secretHash = device?.secretHash!;
    const isMatch = await bcrypt.compare(secret, secretHash);
    if (!isMatch)
      throw new Error("Secret is not match try forget Device Secret!");

    const removed_device = await prisma.device.delete({
      where: { id: deviceId },
    });
    return {
      success: true,
      msg: "Device Removed Successfully!",
      data: removed_device,
    };
  } catch (error: any) {
    return { success: false, msg: error.message, data: null };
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
      throw new Error("Device ID, User ID, and new PIN are required!");
    }

    const device = await prisma.device.findUnique({
      where: { id: deviceId },
    });

    if (!device || device.userId !== userId) {
      throw new Error("Device not found for this user account!");
    }

    const secretHash = await bcrypt.hash(newSecret, 12);

    const updatedDevice = await prisma.device.update({
      where: { id: deviceId },
      data: { secretHash },
      select: {
        id: true,
        deviceName: true,
        updatedAt: true,
      },
    });

    return {
      success: true,
      msg: "Device PIN reset successfully!",
      data: updatedDevice,
    };
  } catch (error: any) {
    return { success: false, msg: error.message, data: null };
  }
};

// const test = async () => {
//   const userId = "e4db8759-0817-4cbb-aa0d-1ac037e43dea";
//   const pin = "1234";

//   console.log("--- 1. CREATING DEVICE ---");
//   const created = await CreateDevice(userId, pin, "Kashif-Main-Rig");
//   console.log(created);

//   if (!created.success || !created.data) return;
//   const { device, jwt_token } = created.data;

//   console.log("\n--- 2. AUTHENTICATING COMPANION (JWT) ---");
//   const auth = await AuthDevice(jwt_token);
//   console.log(auth);

//   console.log("\n--- 3. UNLOCKING DEVICE (PIN VERIFY) ---");
//   const unlock = await UnlockDevice(device.id, userId, pin);
//   console.log(unlock);

//   console.log("\n--- 4. REMOVE DEVICE ---");
//   const remove = await RemoveDevice(device.id, userId, pin);
//   console.log(remove);
// };

// test();
export {
  AuthDevice,
  RemoveDevice,
  CreateDevice,
  UnlockDevice,
  ResetDeviceSecret,
};
export type { ReturnPayload };
