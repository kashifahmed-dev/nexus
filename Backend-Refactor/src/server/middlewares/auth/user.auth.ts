import { NextFunction, Request, Response } from "express";
import {
  JWT_PAYLOAD_TYPE,
  verifyToken,
} from "../../../services/auth/jwt.service.js";
import { normalResponse } from "../../helpers/response.helper.js";
import { CreateUser, LoginUser } from "../../../DB/User.db.js";
import { ValidateOTP } from "../../../services/auth/email.service.js";

export interface AuthRequest extends Request {
  userId?: string;
  user?: JWT_PAYLOAD_TYPE;
}

export const userAuth = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        msg: "Unauthorized: Bearer token missing!",
        data: null,
      });
    }

    const token = authHeader.slice(7).trim();
    const decoded = verifyToken(token);

    if (!decoded.success || !decoded.token_data?.userId) {
      return res.status(401).json({
        success: false,
        msg: decoded.error || "Unauthorized: Invalid or expired token!",
        data: null,
      });
    }

    // Security Guard: C# Companion Device JWT ko User Dashboard routes par block karo!
    if (decoded.token_data.deviceId) {
      return res.status(403).json({
        success: false,
        msg: "Forbidden: Device tokens cannot access user routes.",
        data: null,
      });
    }

    req.userId = decoded.token_data.userId;
    req.user = decoded.token_data as JWT_PAYLOAD_TYPE;
    next();
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      msg: error.message || "Authentication failed",
      data: null,
    });
  }
};
