import type { Request, Response } from "express";
import crypto from "node:crypto";
import { env } from "../../../../configs/env.config.js";
import redis from "../../../DB/redis.db.js";
import { ValidationError } from "../../../utils/customErrorClass.js";
import { ValidationResult } from "../../../utils/types.js";

export type OAuthClientRecord = {
  client_id: string;
  client_name: string;
  redirect_uris: string[];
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
export const authorizeOAuth = () => {};
