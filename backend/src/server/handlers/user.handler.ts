import { Request, Response } from "express";
import { CreateUser, LoginUser } from "../../DB/User.db.js";
import { ValidateOTP } from "../../services/auth/email.service.js";
import { normalResponse } from "../helpers/response.helper.js";
import { hasIllegalChars, isValidGmail } from "../helpers/email.helper.js";
import bcrypt from "bcrypt";
import { prisma } from "../../DB/connect.db.js";
import { AppError } from "../../utils/customErrorClass.js";
import { isDevMode } from "../../../configs/env.config.js";
export const loginHandler = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const userLogin = await LoginUser(email, password);
  if (!userLogin.success) {
    const status =
      userLogin.data && "code" in userLogin.data ? userLogin.data.code : 500;
    const errorCode =
      userLogin.data && "errorStatus" in userLogin.data
        ? userLogin.data.errorStatus
        : undefined;
    return normalResponse(res, status, {
      success: false,
      msg: userLogin.msg,
      ...(errorCode ? { error: errorCode } : {}),
      data: null,
    });
  }
  return normalResponse(res, 200, userLogin);
};
type RegisterBodyPayload = {
  name: string;
  email: string;
  password: string;
  otp: string;
};
/**
 * Register the user after the otp Verification
 */
export const registerUserHandler = async (req: Request, res: Response) => {
  try {
    const { name, email, password, otp }: RegisterBodyPayload = req.body;
    const otpStr = String(otp ?? "").trim();
    const nameStr = String(name ?? "").trim();
    const emailStr = String(email ?? "")
      .trim()
      .toLowerCase();
    const passStr = typeof password === "string" ? password : "";

    if (!/^\d+$/.test(otpStr) || !nameStr || !emailStr || passStr.length < 6) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message:
          "Valid Name, Email, OTP, and password (min 6 chars) are required!",
      });
    }

    if (!isValidGmail(emailStr)) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message:
          "Invalid Gmail address! Only letters, numbers, and periods (6–30 characters) are allowed.",
      });
    }

    const passCheck = hasIllegalChars(passStr);
    if (!passCheck.success) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: passCheck.msg,
      });
    }

    const otpCheck = await ValidateOTP(emailStr, otpStr);
    if (!otpCheck.success) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: otpCheck.msg,
      });
    }

    const registered = await CreateUser(nameStr, emailStr, passStr);
    return normalResponse(res, registered.success ? 201 : 400, registered);
  } catch (err) {
    if (err instanceof AppError && err.isOperational) {
      return normalResponse(res, err.code, {
        success: false,
        msg: err.message,
        error: err.errorStatus,
        data: null,
      });
    }
    if (isDevMode) console.error("[registerUserHandler]", err);
    return normalResponse(res, 500, {
      success: false,
      msg: "Internal server error",
      data: null,
    });
  }
};

export const resetPasswordHandler = async (req: Request, res: Response) => {
  try {
    const { email, otp, newPassword } = req.body;
    const otpStr = String(otp ?? "").trim();
    const emailStr = String(email ?? "")
      .trim()
      .toLowerCase();
    const passStr = typeof newPassword === "string" ? newPassword : "";

    if (!emailStr || !/^\d+$/.test(otpStr) || passStr.length < 6) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message:
          "Valid Email, OTP, and new Password (min 6 Characters) are required!",
      });
    }
    if (!isValidGmail(emailStr)) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: "Invalid Gmail address!",
      });
    }

    const passCheck = hasIllegalChars(passStr);
    if (!passCheck.success) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: passCheck.msg,
      });
    }

    const user = await prisma.user.findUnique({ where: { email: emailStr } });
    if (!user) {
      throw new AppError({
        errorStatus: "NOT_FOUND",
        message: "No user found with this email!",
      });
    }

    const otpCheck = await ValidateOTP(emailStr, otpStr);
    if (!otpCheck.success) {
      throw new AppError({
        errorStatus: "BAD_REQUEST",
        message: otpCheck.msg,
      });
    }

    const hashedPassword = await bcrypt.hash(passStr, 12);
    await prisma.user.update({
      where: { email: emailStr },
      data: { password: hashedPassword },
    });

    return normalResponse(res, 200, {
      success: true,
      msg: "Password reset successfully! You can now log in with your new password.",
      data: null,
    });
  } catch (err) {
    if (err instanceof AppError && err.isOperational) {
      return normalResponse(res, err.code, {
        success: false,
        msg: err.message,
        error: err.errorStatus,
        data: null,
      });
    }
    console.error("[resetPasswordHandler]", err);
    return normalResponse(res, 500, {
      success: false,
      msg: "Internal server error",
      data: null,
    });
  }
};
