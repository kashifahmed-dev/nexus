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
/**
 * Register the user after the otp Verification
 */
export const registerUserHandler = async (req: Request, res: Response) => {
  const { name, email, password, otp, role } = req.body;

  if (!isValidGmail(email)) {
    return normalResponse(res, 400, {
      success: false,
      msg: "Invalid Gmail address! Only letters, numbers, and periods (6–30 characters) are allowed.",
      data: null,
    });
  }

  const otpCheck = await ValidateOTP(email, otp);
  if (!otpCheck.success) {
    return normalResponse(res, 400, otpCheck);
  }

  const registered = await CreateUser(name, email, password, role);
  return normalResponse(res, registered.success ? 201 : 400, registered);
};

export const resetPasswordHandler = async (req: Request, res: Response) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return normalResponse(res, 400, {
      success: false,
      msg: "Email, OTP, and new password are required!",
      data: null,
    });
  }

  // 1. Verify OTP from Redis
  const otpCheck = await ValidateOTP(email, otp);
  if (!otpCheck.success) {
    return normalResponse(res, 400, otpCheck);
  }

  // 2. Find user in PostgreSQL
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return normalResponse(res, 404, {
      success: false,
      msg: "No user found with this email!",
      data: null,
    });
  }

  // 3. Hash new password with 12 rounds and update in DB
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
