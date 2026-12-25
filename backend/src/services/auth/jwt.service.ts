import { error } from "node:console";
import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../../../configs/env.config.js";

export type JWT_PAYLOAD_TYPE = {
  userId: string;
  deviceId?: string;
  email?: string;
  role?: string;
  currentMcpTokenId?: string;
  oauthJti?: string;
  oauthClientId?: string;
  tokenType?: "oauth_access" | "oauth_refresh";
};

export const generateToken = (
  payload: JWT_PAYLOAD_TYPE,
  expiresIn: SignOptions["expiresIn"] = "7d",
  isMCP: boolean = false,
): string | null => {
  try {
    const token: string = jwt.sign(
      payload,
      isMCP ? env.MCP_JWT_SECRET! : env.JWT_SECRET!,
      { expiresIn },
    );
    return token;
  } catch (error) {
    console.error("[JWT SERVICE] Error generating token:", error);
    return null;
  }
};

export const verifyToken = (
  token: string,
  isMCP: boolean = false,
): { success: boolean; token_data: any | null; error?: string } => {
  try {
    const decodedToken = jwt.verify(
      token,
      isMCP ? env.MCP_JWT_SECRET! : env.JWT_SECRET!,
    );
    return { success: true, token_data: decodedToken };
  } catch (err: any) {
    // console.error("[JWT SERVICE] Error verifying token:", err.message);
    return {
      success: false,
      token_data: null,
      error: err.message || "Invalid Token",
    };
  }
};
