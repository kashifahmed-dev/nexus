import { Router } from "express";
import { userAuth } from "../middlewares/auth/user.auth.js";
import { rateLimiter } from "../middlewares/rate_limiter.middleware.js";
import {
  getMcpTokenHandler,
  refreshMcpTokenHandler,
} from "../handlers/mcp.handler.js";

const router = Router();

router.get("/token", userAuth, getMcpTokenHandler);
router.post("/refresh", userAuth, rateLimiter(5, 60), refreshMcpTokenHandler);

export default router;
