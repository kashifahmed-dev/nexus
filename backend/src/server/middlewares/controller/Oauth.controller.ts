import type { Request, Response } from "express";
import crypto from "node:crypto";
import { env } from "../../../../configs/env.config.js";
import redis from "../../../DB/redis.db.js";
import { ValidationError } from "../../../utils/customErrorClass.js";
import { ValidationResult } from "../../../utils/types.js";
import { AuthRequest } from "../auth/user.auth.js";
import { error } from "node:console";
import {
  issueOAuthTokens,
  oauthRefreshKey,
} from "../../../services/auth/mcp.service.js";
import { verifyToken } from "../../../services/auth/jwt.service.js";

export type OAuthClientRecord = {
  client_id: string;
  client_name: string;
  redirect_uris: string[];
};
type OAuthCodeRecord = {
  userId: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: "S256";
  scope: string;
};
export const getBaseUrl = () => {
  const url = env.BACKEND_URL.trim().replace(/\/+$/, "");
  if (!url) throw new Error("BACKEND_URL is not configured");
  return url;
};

export const getFrontendUrl = () => {
  const url = (env.FE_URL ?? "").trim().replace(/\/+$/, "");
  if (!url) throw new Error("FE_URL is not configured");
  return url;
};

export const asString = (value: unknown) =>
  typeof value === "string" ? value : "";

export const isValidCodeChallenge = (value: string) =>
  /^[A-Za-z0-9_-]{43,128}$/.test(value);

export const getOAuthClient = async (
  clientId: string,
): Promise<OAuthClientRecord | null> => {
  const raw = await redis.get(`mcp_oauth_client:${clientId}`);
  if (!raw) return null;
  return (typeof raw === "string" ? JSON.parse(raw) : raw) as OAuthClientRecord;
};

export const buildErrorRedirect = (
  redirectUri: string,
  error: string,
  errorDescription: string,
  state?: string,
) => {
  const url = new URL(redirectUri);
  url.searchParams.set("error", error);
  url.searchParams.set("error_description", errorDescription);
  if (state) url.searchParams.set("state", state);
  return url.toString();
};

// MCP resource metadata
export const getProtectedResourceMetadata = (_req: Request, res: Response) => {
  const baseUrl = getBaseUrl();

  res.json({
    resource: `${baseUrl}/mcp`,
    authorization_servers: [baseUrl],
    bearer_methods_supported: ["header"],
  });
};

export const getAuthorizationServerMetadata = (
  _req: Request,
  res: Response,
) => {
  const baseUrl = getBaseUrl();
  res.json({
    issuer: baseUrl,
    authorization_endpoint: `${baseUrl}/oauth/authorize`,
    token_endpoint: `${baseUrl}/oauth/token`,
    registration_endpoint: `${baseUrl}/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
  });
};

export const registerOAuthClient = async (req: Request, res: Response) => {
  const { client_name, redirect_uris } = req.body ?? {};
  const isInvalid_client_metadata =
    typeof client_name !== "string" ||
    !client_name.trim() ||
    !Array.isArray(redirect_uris) ||
    redirect_uris.length === 0 ||
    !redirect_uris.every((uri) => typeof uri === "string");

  if (isInvalid_client_metadata)
    return res.status(400).json({
      error: "invalid_client_metadata",
      error_description: "client_name and redirect_uris are required.",
    });

  const validRedirectUris = redirect_uris.every((uri: string) => {
    try {
      const url = new URL(uri);
      return (
        url.protocol === "https:" ||
        (url.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
      );
    } catch {
      return false;
    }
  });

  if (!validRedirectUris) {
    return res.status(400).json({
      error: "invalid_redirect_uri",
      error_description: "Redirect URIs must use HTTPS or loopback HTTP.",
    });
  }

  const clientId = crypto.randomUUID();
  const registration = {
    client_id: clientId,
    client_name: client_name.trim(),
    redirect_uris,
    response_types: ["code"],
    grant_types: ["authorization_code", "refresh_token"],
    token_endpoint_auth_method: "none",
  };

  try {
    await redis.set(
      `mcp_oauth_client:${clientId}`,
      JSON.stringify(registration),
      { ex: 60 * 60 * 24 * 30 },
    );

    return res.status(201).json(registration);
  } catch {
    return res.status(500).json({ error: "server_error" });
  }
};

const verifyClientAndRedirect = async (
  clientId: string,
  redirectUri: string,
): Promise<ValidationResult> => {
  try {
    if (!clientId || !redirectUri)
      throw new ValidationError({
        ok: false,
        error: "invalid_request",
        error_description: "client_id and redirect_uri are required",
      });
    const client = await getOAuthClient(clientId);
    if (!client) {
      throw new ValidationError({
        ok: false as const,
        error: "invalid_client",
        error_description: "Unknown client_id.",
      });
    }
    if (!client.redirect_uris.includes(redirectUri)) {
      throw new ValidationError({
        ok: false as const,
        error: "invalid_redirect_uri",
        error_description: "redirect_uri does not match registered URIs.",
      });
    }
    return { ok: true as const, client };
  } catch (error: unknown) {
    if (error instanceof ValidationError) {
      return error.toJSON();
    }
    throw error;
  }
};
const buildConsentUrl = (
  client: OAuthClientRecord,
  params: {
    redirectUri: string;
    codeChallenge: string;
    state: string;
    scope: string;
  },
) => {
  const url = new URL(`${getFrontendUrl()}/oauth/consent`);
  url.searchParams.set("client_id", client.client_id);
  url.searchParams.set("client_name", client.client_name);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  if (params.state) url.searchParams.set("state", params.state);
  if (params.scope) url.searchParams.set("scope", params.scope);
  return url.toString();
};
export const authorizeOAuthhandler = async (req: Request, res: Response) => {
  const clientId = asString(req.query.client_id);
  const redirectUri = asString(req.query.redirect_uri);
  const responseType = asString(req.query.response_type);
  const codeChallenge = asString(req.query.code_challenge);
  const codeChallengeMethod = asString(req.query.code_challenge_method);
  const state = asString(req.query.state);
  const scope = asString(req.query.scope);

  try {
    // Verify badge (never redirect before this passes)
    const check = await verifyClientAndRedirect(clientId, redirectUri);
    if (!check.ok) {
      return res.status(400).json({
        error: check.error,
        error_description: check.error_description,
      });
    }

    // Check OAuth + PKCE rules (safe to redirect errors now)
    if (responseType !== "code") {
      return res.redirect(
        buildErrorRedirect(
          redirectUri,
          "unsupported_response_type",
          "Only response_type=code is supported.",
          state,
        ),
      );
    }

    if (
      !isValidCodeChallenge(codeChallenge) ||
      codeChallengeMethod !== "S256"
    ) {
      return res.redirect(
        buildErrorRedirect(
          redirectUri,
          "invalid_request",
          "Valid PKCE code_challenge and code_challenge_method=S256 are required.",
          state,
        ),
      );
    }

    // 3. Send user to frontend consent page
    return res.redirect(
      buildConsentUrl(check.client, {
        redirectUri,
        codeChallenge,
        state,
        scope,
      }),
    );
  } catch {
    return res.status(500).json({ error: "server_error" });
  }
};

const buildCodeRedirect = (
  redirectUrl: string,
  code: string,
  state?: string,
) => {
  const url = new URL(redirectUrl);
  url.searchParams.set("code", code);
  if (state) url.searchParams.set("state", state);
  return url.toString();
};
export const approveOAuth = async (req: AuthRequest, res: Response) => {
  const body = req.body ?? {};
  const { approved } = body;
  const clientId = asString(body.client_id);
  const redirectUri = asString(body.redirect_uri);
  const codeChallenge = asString(body.code_challenge);
  const codeChallengeMethod = asString(body.code_challenge_method);
  const stateStr = asString(body.state);
  const scopeStr = asString(body.scope);

  if (!req.userId) {
    return res.status(401).json({ error: "unauthorized" });
  }
  try {
    // Re Verify Client + Exact Redirect_uri
    const check = await verifyClientAndRedirect(clientId, redirectUri);
    if (!check.ok) {
      return res.status(400).json({
        error: check.error,
        error_description: check.error_description,
      });
    }
    if (approved === false) {
      return res.json({
        redirect_to: buildErrorRedirect(
          redirectUri,
          "access_denied",
          "User denied authorization.",
          stateStr,
        ),
      });
    }
    if (approved !== true) {
      return res.status(400).json({
        error: "invalid_request",
        error_description: "approved must be a boolean.",
      });
    }
    // Re-verify PKCE
    if (
      !isValidCodeChallenge(codeChallenge) ||
      codeChallengeMethod !== "S256"
    ) {
      return res.status(400).json({
        error: "invalid_request",
        error_description:
          "Valid PKCE code_challenge and code_challenge_method=S256 are required.",
      });
    }
    const code = crypto.randomBytes(32).toString("base64url");
    await redis.set(
      `mcp_oauth_code:${code}`,
      JSON.stringify({
        userId: req.userId,
        clientId: check.client.client_id,
        redirectUri,
        codeChallenge,
        codeChallengeMethod: "S256",
        scope: scopeStr,
      }),
      { ex: 60 },
    );
    return res.json({
      redirect_to: buildCodeRedirect(redirectUri, code, stateStr),
    });
  } catch {
    return res.status(500).json({ error: "server_error" });
  }
};
const verifyPkceChallenge = (verifier: string, expectedChallenge: string) => {
  if (!verifier) return false;
  const computed = crypto
    .createHash("sha256")
    .update(verifier)
    .digest("base64url");

  const a = Buffer.from(computed);
  const b = Buffer.from(expectedChallenge);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

async function refreshTokenGrantHelper(
  body: Record<string, unknown>,
  res: Response,
) {
  const refreshToken = asString(body.refresh_token);
  const clientId = asString(body.client_id);

  if (!refreshToken) {
    return res.status(400).json({
      error: "invalid_request",
      error_description: "refresh_token is required.",
    });
  }

  const decoded = verifyToken(refreshToken, true);
  const { userId, oauthJti, oauthClientId, tokenType } =
    decoded.token_data || {};

  if (
    !decoded.success ||
    tokenType !== "oauth_refresh" ||
    !userId ||
    !oauthJti ||
    !oauthClientId
  ) {
    return res.status(400).json({
      error: "invalid_grant",
      error_description: "Invalid or expired refresh token.",
    });
  }

  if (clientId && clientId !== oauthClientId) {
    return res.status(400).json({
      error: "invalid_grant",
      error_description: "client_id does not match refresh token.",
    });
  }

  // Consume old refresh token atomically (rotation)
  const raw = await redis.getdel(oauthRefreshKey(oauthJti));
  if (!raw) {
    return res.status(400).json({
      error: "invalid_grant",
      error_description: "Refresh token already used or revoked.",
    });
  }

  const tokens = await issueOAuthTokens(userId, oauthClientId);
  return res.json(tokens);
}
async function authorizationCodeGrantHelper(
  body: Record<string, unknown>,
  res: Response,
) {
  const code = asString(body.code);
  const clientId = asString(body.client_id);
  const redirectUri = asString(body.redirect_uri);
  const codeVerifier = asString(body.code_verifier);

  if (!code || !clientId || !redirectUri || !codeVerifier) {
    return res.status(400).json({
      error: "invalid_request",
      error_description:
        "code, client_id, redirect_uri, and code_verifier are required.",
    });
  }

  // Read & delete in one atomic step (one-time code)
  const raw = await redis.getdel(`mcp_oauth_code:${code}`);
  if (!raw) {
    return res.status(400).json({
      error: "invalid_grant",
      error_description: "Invalid or expired authorization code.",
    });
  }

  const record = (
    typeof raw === "string" ? JSON.parse(raw) : raw
  ) as OAuthCodeRecord;

  if (record.clientId !== clientId || record.redirectUri !== redirectUri) {
    return res.status(400).json({
      error: "invalid_grant",
      error_description: "client_id or redirect_uri does not match code.",
    });
  }

  if (!verifyPkceChallenge(codeVerifier, record.codeChallenge)) {
    return res.status(400).json({
      error: "invalid_grant",
      error_description: "Invalid PKCE code_verifier.",
    });
  }

  const tokens = await issueOAuthTokens(record.userId, record.clientId);
  return res.json(tokens);
}

export const tokenOAuth = async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const grantType = asString(body.grant_type);

  try {
    if (grantType === "refresh_token") {
      return await refreshTokenGrantHelper(body, res);
    }

    if (grantType === "authorization_code") {
      return await authorizationCodeGrantHelper(body, res);
    }

    return res.status(400).json({
      error: "unsupported_grant_type",
      error_description: "Unsupported grant_type.",
    });
  } catch {
    return res.status(500).json({ error: "server_error" });
  }
};
