import { NextFunction, Request, Response } from "express";
import {
  verifyMcpAccess,
  verifyOAuthAccessToken,
} from "../../../services/auth/mcp.service.js";
import { env, isDevMode } from "../../../../configs/env.config.js";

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

    let userId: string | null = null;
    let clientId: string | null = null;

    if (token) {
      const oauth = await verifyOAuthAccessToken(token);
      if (oauth) {
        userId = oauth.userId;
        clientId = oauth.clientId;
      } else {
        userId = await verifyMcpAccess(token);
        clientId = userId;
      }
    }

    if (!userId) {
      const baseUrl = env.BACKEND_URL.trim().replace(/\/+$/, "");
      if (baseUrl) {
        res.setHeader(
          "WWW-Authenticate",
          `Bearer resource_metadata="${baseUrl}/.well-known/oauth-protected-resource/mcp"`,
        );
      }
      return res
        .status(401)
        .json({ error: "Unauthorized: Invalid or revoked MCP token" });
    }

    if (isDevMode) {
      console.log("[MCP CLIENT]", {
        userId,
        clientId,
        method: req.method,
        userAgent: req.headers["user-agent"] || "unknown",
      });
    }

    (req as any).auth = {
      token,
      clientId: clientId || userId,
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
