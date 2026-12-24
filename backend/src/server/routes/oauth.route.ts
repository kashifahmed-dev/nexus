import { Router } from "express";
import { env } from "../../../configs/env.config.js";

const router = Router();

const getBaseUrl = () => {
  const url = env.BACKEND_URL.trim().replace(/\/+$/, "");
  if (!url) throw new Error("BACKEND_URL is not configured");
  return url;
};

// MCP resource metadata
router.get("/oauth-protected-resource/mcp", (_req, res) => {
  const baseUrl = getBaseUrl();

  res.json({
    resource: `${baseUrl}/mcp`,
    authorization_servers: [baseUrl],
    bearer_methods_supported: ["header"],
  });
});
router.get("/oauth-authorization-server", (_req, res) => {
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
});
export default router;
