import { Response, Router } from "express";
import { AuthRequest, userAuth } from "../middlewares/auth/user.auth.js";
import {
  getChatSession,
  getRecentChatMessages,
  getUserChatSessions,
} from "../../DB/chatSession.db.js";
import { normalResponse } from "../helpers/response.helper.js";
import { getDailyTokenUsage } from "../../AI/Token_Expense/Token.calculator.js";
import { getUserAnalytics } from "../../DB/analytics.db.js";

const router = Router();
router.get("/usage", userAuth, async (req: AuthRequest, res: Response) => {
  try {
    const usage = await getDailyTokenUsage(req.userId!);
    return normalResponse(res, 200, {
      success: true,
      msg: "Token usage fetched successfully",
      data: usage,
    });
  } catch (error: any) {
    console.error("[GET /chat/usage ERROR]:", error);
    return normalResponse(res, 500, {
      success: false,
      msg: "Something went wrong. Please try again.",
      data: null,
    });
  }
});
router.get("/analytics", userAuth, async (req: AuthRequest, res: Response) => {
  try {
    const analytics = await getUserAnalytics(req.userId!);
    return normalResponse(res, 200, {
      success: true,
      msg: "Analytics fetched successfully",
      data: analytics,
    });
  } catch (error: any) {
    console.error("[GET /chat/analytics ERROR]:", error);
    return normalResponse(res, 500, {
      success: false,
      msg: "Could not load analytics right now.",
      data: null,
    });
  }
});
router.get("/sessions", userAuth, async (req: AuthRequest, res: Response) => {
  try {
    const sessions = await getUserChatSessions(req.userId!, 10);
    return normalResponse(res, 200, {
      success: true,
      msg: "Sessions fetched successfully",
      data: sessions,
    });
  } catch (error: any) {
    console.error("[GET /chat/sessions ERROR]:", error);
    return normalResponse(res, 500, {
      success: false,
      msg: "Something went wrong. Please try again.",
      data: null,
    });
  }
});
router.get("/:sessionId", userAuth, async (req: AuthRequest, res: Response) => {
  const sessionId = req.params.sessionId as string;
  if (!sessionId)
    return normalResponse(res, 404, {
      success: false,
      msg: "Chat Session not Found!",
      data: null,
    });
  try {
    const limitParam = Number(req.query.limit);
    const limit = Number.isFinite(limitParam) ? limitParam : 10;
    const cursor =
      typeof req.query.cursor === "string" && req.query.cursor.trim()
        ? req.query.cursor.trim()
        : undefined;

    const userChat = await getChatSession(req.userId!, sessionId, {
      limit,
      cursor,
    });
    if (!userChat)
      return normalResponse(res, 404, {
        success: false,
        msg: "Chat Session Not Found",
        data: null,
      });
    return normalResponse(res, 200, {
      success: true,
      msg: "Chat session fetched successfully",
      data: userChat,
    });
  } catch (error: any) {
    return normalResponse(res, 500, {
      success: false,
      msg: error.msg || "Something went wrong",
      data: null,
    });
  }
});
export default router;
