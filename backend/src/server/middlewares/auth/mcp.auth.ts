import { NextFunction, Request, Response } from "express";
import { verifyMcpAccess } from "../../../services/auth/mcp.service.js";
import { isDevMode } from "../../../../configs/env.config.js";

export const mcpAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const bearer = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.slice(7).trim()
      : "";
    const queryToken =
      typeof req.query.token === "string" ? req.query.token.trim() : "";
    const token = bearer || queryToken;

    const userId = token ? await verifyMcpAccess(token) : null;
    if (!userId) {
      return res
        .status(401)
        .json({ error: "Unauthorized: Invalid or revoked MCP token" });
    }
    if (isDevMode) {
      console.log("[MCP CLIENT]", {
        userId,
        method: req.method,
        userAgent: req.headers["user-agent"] || "unknown",
      });
    }

    (req as any).auth = {
      token,
      clientId: userId,
      scopes: ["mcp"],
      extra: { userId },
    };
    next();
  } catch (error: any) {
    return res
      .status(500)
      .json({ error: error.message || "Internal Server Error" });
  }
};
