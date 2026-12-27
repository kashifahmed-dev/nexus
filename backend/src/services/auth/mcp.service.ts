import crypto from "node:crypto";
import { prisma } from "../../DB/connect.db.js";
import { redis } from "../../DB/redis.db.js";
import { encryptUrl, decryptUrl } from "../../utils/crypto.js";
import { generateToken, verifyToken } from "./jwt.service.js";
import { AppError } from "../../utils/customErrorClass.js";

const MCP_TTL_SEC = 30 * 24 * 60 * 60;
const redisKey = (userId: string) => `mcp_token_id:${userId}`;

export const generateOrRefreshMcpToken = async (userId: string) => {
  const tokenId = crypto.randomUUID();
  const rawToken = generateToken(
    { userId, currentMcpTokenId: tokenId },
    "30d",
    true,
  );
  if (!rawToken) {
    throw new AppError({
      errorStatus: "INTERNAL_ERROR",
      message: "Failed to sign MCP token",
    });
  }

  await prisma.user.update({
    where: { id: userId },
    data: { mcpToken: encryptUrl(rawToken), current_MCP_Token_id: tokenId },
  });
  await redis.set(redisKey(userId), tokenId, { ex: MCP_TTL_SEC });

  return { token: rawToken, expiresAt: Date.now() + MCP_TTL_SEC * 1000 };
};

export const getMcpToken = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { mcpToken: true, current_MCP_Token_id: true },
  });
  if (!user?.mcpToken || !user.current_MCP_Token_id) return null;

  const rawToken = decryptUrl(user.mcpToken);
  const check = verifyToken(rawToken, true);
  if (!check.success) return null;

  return {
    token: rawToken,
    expiresAt: check.token_data?.exp ? check.token_data.exp * 1000 : null,
  };
};

export const revokeMcpToken = async (userId: string) => {
  await prisma.user.update({
    where: { id: userId },
    data: { mcpToken: null, current_MCP_Token_id: null },
  });
  await redis.del(redisKey(userId));
};

export const verifyMcpAccess = async (
  rawToken: string,
): Promise<string | null> => {
  const decoded = verifyToken(rawToken, true);
  const { userId, currentMcpTokenId } = decoded.token_data || {};
  if (!decoded.success || !userId || !currentMcpTokenId) return null;

  let activeId = await redis.get<string>(redisKey(userId));
  if (!activeId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { current_MCP_Token_id: true },
    });
    activeId = user?.current_MCP_Token_id ?? null;
    if (activeId)
      await redis.set(redisKey(userId), activeId, { ex: MCP_TTL_SEC });
  }

  return activeId === currentMcpTokenId ? userId : null;
};
const OAUTH_ACCESS_TTL_SEC = 60 * 60; // 1 hour
const OAUTH_REFRESH_TTL_SEC = 30 * 24 * 60 * 60; // 30 days

export const oauthAccessKey = (jti: string) => `mcp_oauth_token:${jti}`;
export const oauthRefreshKey = (jti: string) => `mcp_oauth_refresh:${jti}`;

export const issueOAuthTokens = async (userId: string, clientId: string) => {
  const accessJti = crypto.randomUUID();
  const refreshJti = crypto.randomUUID();

  const accessToken = generateToken(
    {
      userId,
      oauthJti: accessJti,
      oauthClientId: clientId,
      tokenType: "oauth_access",
    },
    OAUTH_ACCESS_TTL_SEC,
    true,
  );

  const refreshToken = generateToken(
    {
      userId,
      oauthJti: refreshJti,
      oauthClientId: clientId,
      tokenType: "oauth_refresh",
    },
    OAUTH_REFRESH_TTL_SEC,
    true,
  );

  if (!accessToken || !refreshToken) {
    throw new AppError({
      errorStatus: "INTERNAL_ERROR",
      message: "Failed to sign OAuth tokens",
    });
  }

  await redis.set(
    oauthAccessKey(accessJti),
    JSON.stringify({ userId, clientId }),
    { ex: OAUTH_ACCESS_TTL_SEC },
  );

  await redis.set(
    oauthRefreshKey(refreshJti),
    JSON.stringify({ userId, clientId }),
    { ex: OAUTH_REFRESH_TTL_SEC },
  );

  return {
    access_token: accessToken,
    token_type: "Bearer",
    expires_in: OAUTH_ACCESS_TTL_SEC,
    refresh_token: refreshToken,
  };
};
export const verifyOAuthAccessToken = async (
  rawToken: string,
): Promise<{ userId: string; clientId: string } | null> => {
  const decoded = verifyToken(rawToken, true);
  const { userId, oauthJti, oauthClientId, tokenType } =
    decoded.token_data || {};
  if (
    !decoded.success ||
    tokenType !== "oauth_access" ||
    !userId ||
    !oauthJti ||
    !oauthClientId
  )
    return null;

  const active = await redis.get(oauthAccessKey(oauthJti));
  if (!active) return null;

  return { userId, clientId: oauthClientId };
};
