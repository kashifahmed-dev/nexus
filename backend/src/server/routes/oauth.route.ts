import { Router } from "express";
import {
  approveOAuth,
  authorizeOAuthhandler,
  getAuthorizationServerMetadata,
  getProtectedResourceMetadata,
  registerOAuthClient,
} from "../middlewares/controller/Oauth.controller.js";
import { userAuth } from "../middlewares/auth/user.auth.js";

const router = Router();

router.get(
  "/.well-known/oauth-protected-resource/mcp",
  getProtectedResourceMetadata,
);
router.get(
  "/.well-known/oauth-authorization-server",
  getAuthorizationServerMetadata,
);
router.post("/oauth/register", registerOAuthClient);
router.get("/oauth/authorize", authorizeOAuthhandler);
router.post("/oauth/approve", userAuth, approveOAuth);
export default router;
