import { Router } from "express";
import {
  authorizeOAuthhandler,
  getAuthorizationServerMetadata,
  getProtectedResourceMetadata,
  registerOAuthClient,
} from "../middlewares/controller/Oauth.controller.js";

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
export default router;
