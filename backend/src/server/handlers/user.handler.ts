import { Request, Response } from "express";
import { CreateUser, LoginUser } from "../../DB/User.db.js";
import { ValidateOTP } from "../../services/auth/email.service.js";
import { normalResponse } from "../helpers/response.helper.js";
import { isValidGmail } from "../helpers/email.helper.js";
import bcrypt from "bcrypt";
import { prisma } from "../../DB/connect.db.js";
export const loginHandler = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const userLogin = await LoginUser(email, password);
  if (!userLogin.success) {
    return normalResponse(res, 401, {
      success: false,
      msg: "Unauthorized: " + userLogin.msg,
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
  const { name, email, password, otp }: RegisterBodyPayload = req.body;
  const otpStr = String(otp ?? "").trim();
  const nameStr = String(name ?? "").trim();
  const emailStr = String(email ?? "").trim();
  const passStr = typeof password === "string" ? password : "";

  if (
    !otpStr ||
    isNaN(Number(otpStr)) ||
    !nameStr ||
    !emailStr ||
    passStr.length < 6
  ) {
    return normalResponse(res, 400, {
      success: false,
      msg: "Valid Name, Email, OTP, and password (min 6 chars) are required!",
      data: null,
    });
  }

  if (!isValidGmail(emailStr)) {
    return normalResponse(res, 400, {
      success: false,
      msg: "Invalid Gmail address! Only letters, numbers, and periods (6–30 characters) are allowed.",
      data: null,
    });
  }

  const otpCheck = await ValidateOTP(emailStr, otpStr);
  if (!otpCheck.success) {
    return normalResponse(res, 400, otpCheck);
  }

  const registered = await CreateUser(nameStr, emailStr, passStr);
  return normalResponse(res, registered.success ? 201 : 400, registered);
};

export const resetPasswordHandler = async (req: Request, res: Response) => {
  const { email, otp, newPassword } = req.body;
  const otpStr = String(otp ?? "").trim();
  const emailStr = String(email ?? "").trim();
  const passStr = typeof newPassword === "string" ? newPassword : "";
  if (!emailStr || !otpStr || !passStr || passStr.length < 6) {
    return normalResponse(res, 400, {
      success: false,
      msg: "Email, OTP, and new Password (min 6 Characters) are required!",
      data: null,
    });
  }

  const otpCheck = await ValidateOTP(emailStr, otpStr);
  if (!otpCheck.success) {
    return normalResponse(res, 400, otpCheck);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return normalResponse(res, 404, {
      success: false,
      msg: "No user found with this email!",
      data: null,
    });
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { email },
    data: { password: hashedPassword },
  });

  return normalResponse(res, 200, {
    success: true,
    msg: "Password reset successfully! You can now log in with your new password.",
    data: null,
  });
};
