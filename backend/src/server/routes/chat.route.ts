import { Router } from "express";
import { userAuth } from "../middlewares/auth/user.auth.js";
import {
  ChatCompactHandler,
  GetAnalyticsHandler,
  GetSessionHandler,
  GetSessionsHandler,
  GetSessionUsageHandler,
} from "../middlewares/controller/chat.controller.js";

const router = Router();

router.get("/usage", userAuth, GetSessionUsageHandler);
router.get("/analytics", userAuth, GetAnalyticsHandler);
router.get("/sessions", userAuth, GetSessionsHandler);
router.get("/:sessionId", userAuth, GetSessionHandler);
router.post("/:sessionId/compact", userAuth, ChatCompactHandler);

export default router;
