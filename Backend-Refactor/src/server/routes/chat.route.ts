import { Response, Router } from "express";
import { AuthRequest, userAuth } from "../middlewares/auth/user.auth.js";
import {
  getChatSession,
  getRecentChatMessages,
} from "../../DB/chatSession.db.js";
import { normalResponse } from "../helpers/response.helper.js";

const router = Router();

router.get("/:sessionId", userAuth, async (req: AuthRequest, res: Response) => {
  const sessionId = req.params.sessionId as string;
  if (!sessionId)
    return normalResponse(res, 404, {
      success: false,
      msg: "Chat Session not Found!",
      data: null,
    });
  try {
    const userChat = await getChatSession(sessionId);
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
