import bcrypt from "bcrypt";
import { prisma } from "./connect.db.js";
import { generateToken } from "../services/auth/jwt.service.js";
import { equal } from "node:assert";
import { User } from "@prisma/client";
import { ReturnPayload } from "../Types/Types.js";
import { isDevMode } from "../../configs/env.config.js";
import { logFail } from "../../Tests/helper.logs.js";

/**
 * 1. Register a new user with hashed password
 * @param name
 * @param email
 * @param password
 * @param role
 */
const CreateUser = async (
  name: string,
  email: string,
  password: string,
  role: string = "user",
): Promise<ReturnPayload> => {
  try {
    if (!email || !password || !name) {
      throw new Error("Name, email, and password are required!");
    }
    const normalizedEmail = email.trim().toLowerCase();
    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    });
    if (existingUser) {
      throw new Error("User with this email already exists!");
    }

    // Hash password with 12 salt rounds
    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        password: hashedPassword,
        role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Generate JWT Auth Token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      success: true,
      msg: "User created successfully!",
      data: { user, token },
    };
  } catch (error: any) {
    return { success: false, msg: error.message, data: null };
  }
};

/**
 * 2. Authenticate / Login user with email & password
 * @param email
 * @param password
 */
const LoginUser = async (
  email: string,
  password: string,
): Promise<ReturnPayload> => {
  try {
    if (!email || !password) {
      throw new Error("Email and password are required!");
    }
    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    });
    if (!user) {
      throw new Error("Invalid email or password!");
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new Error("Invalid email or password!");
    }

    // Exclude password from returned user object
    const { password: _, ...safeUser } = user;

    const token = generateToken({
      userId: safeUser.id,
      email: safeUser.email,
      role: safeUser.role,
    });

    return {
      success: true,
      msg: "Login successful!",
      data: { user: safeUser, token },
    };
  } catch (error: any) {
    if (isDevMode) logFail(error.message);
    return {
      success: false,
      msg: "Something Went Wrong , Try Again",
      data: null,
    };
  }
};

type SafeUserType = {
  id: string;
  name: string;
  email: string;
  role: string;
  devices?: any[];
};
/**
 * 3. Fetch user details by ID (optionally includes their linked devices)
 * @param userId
 * @param includeDevices
 */
const GetUserById = async (
  userId: string,
  includeDevices: boolean = false,
): Promise<ReturnPayload<SafeUserType | null>> => {
  try {
    if (!userId) throw new Error("User ID is required!");

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        devices: includeDevices,
      },
    });

    if (!user) {
      throw new Error("User not found!");
    }

    return {
      success: true,
      msg: "User fetched successfully!",
      data: user,
    };
  } catch (error: any) {
    return { success: false, msg: error.message, data: null };
  }
};

/**
 * 4. Update user profile (Name or Password)
 * @param userId
 * @param updateData
 */
const UpdateUser = async (
  userId: string,
  updateData: { name?: string; password?: string },
): Promise<ReturnPayload> => {
  try {
    if (!userId) throw new Error("User ID is required!");

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) throw new Error("User not found!");

    const dataToUpdate: { name?: string; password?: string } = {};

    if (updateData.name) {
      dataToUpdate.name = updateData.name;
    }

    if (updateData.password) {
      dataToUpdate.password = await bcrypt.hash(updateData.password, 12);
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: dataToUpdate,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      success: true,
      msg: "User updated successfully!",
      data: updatedUser,
    };
  } catch (error: any) {
    return { success: false, msg: error.message, data: null };
  }
};

/**
 * 5. Delete user account (requires password verification for security)
 * Note: Cascade delete will automatically remove all devices belonging to this user!
 * @param userId
 * @param password
 */
const DeleteUser = async (
  userId: string,
  password: string,
): Promise<ReturnPayload> => {
  try {
    if (!userId || !password) {
      throw new Error("User ID and password are required!");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) throw new Error("User not found!");

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new Error("Incorrect password! Deletion aborted.");
    }

    const deletedUser = await prisma.user.delete({
      where: { id: userId },
      select: {
        id: true,
        email: true,
      },
    });

    return {
      success: true,
      msg: "User account and all linked devices deleted successfully!",
      data: deletedUser,
    };
  } catch (error: any) {
    return { success: false, msg: error.message, data: null };
  }
};

export { CreateUser, LoginUser, GetUserById, UpdateUser, DeleteUser };
export type { ReturnPayload };
