import { Response } from "express";
import { getAgents } from "../../../AI/agents/index.js";
import {
  getChatSession,
  getChatSessionSummary,
  getRecentChatMessages,
  getUserChatSessions,
  saveChatSessionSummary,
} from "../../../DB/chatSession.db.js";
import { normalResponse } from "../../helpers/response.helper.js";
import { AuthRequest } from "../auth/user.auth.js";
import { getDailyTokenUsage } from "../../../AI/Token_Expense/Token.calculator.js";
import { getUserAnalytics } from "../../../DB/analytics.db.js";
import { isDevMode } from "../../../../configs/env.config.js";

export const ChatCompactHandler = async (req: AuthRequest, res: Response) => {
  const sessionId = req.params.sessionId as string;
  if (!sessionId) {
    return normalResponse(res, 400, {
      success: false,
      msg: "Session ID is required.",
      data: null,
    });
  }

  try {
    const session = await getChatSessionSummary(req.userId!, sessionId);
    if (!session) {
      return normalResponse(res, 404, {
        success: false,
        msg: "Chat session not found.",
        data: null,
      });
    }

    const recentMessages = await getRecentChatMessages(
      sessionId,
      50,
      session.compactedAt,
    );
    if (recentMessages.length === 0) {
      return normalResponse(res, 400, {
        success: false,
        msg: "No messages to compact yet.",
        data: null,
      });
    }

    const transcript = recentMessages
      .map((msg) => {
        const tools = msg.executions?.length
          ? ` [Tools: ${msg.executions
              .map((e) => `${e.toolName}(${e.status})`)
              .join(", ")}]`
          : "";
        return `${msg.role.toUpperCase()}: ${msg.content}${tools}`;
      })
      .join("\n\n");

    const prompt = [
      session.summary ? `Previous summary:\n${session.summary}\n` : "",
      `Messages:\n${transcript}`,
    ]
      .filter(Boolean)
      .join("\n");

    const result = await getAgents().compactAgent.workLoop({
      request: prompt,
    });
    const summary = result.finalMessage?.trim();

    if (!summary) {
      return normalResponse(res, 500, {
        success: false,
        msg: "Could not generate a summary.",
        data: null,
      });
    }

    const updated = await saveChatSessionSummary(
      req.userId!,
      sessionId,
      summary,
    );

    return normalResponse(res, 200, {
      success: true,
      msg: "Chat compacted successfully.",
      data: updated,
    });
  } catch (error: unknown) {
    console.error("[POST /chat/:sessionId/compact ERROR]:", error);
    return normalResponse(res, 500, {
      success: false,
      msg: "Failed to compact chat session.",
      data: null,
    });
  }
};
export const GetSessionHandler = async (req: AuthRequest, res: Response) => {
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
};

export const GetSessionUsageHandler = async (
  req: AuthRequest,
  res: Response,
) => {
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
};
export const GetSessionsHandler = async (req: AuthRequest, res: Response) => {
  try {
    const sessions = await getUserChatSessions(req.userId!, 10);
    return normalResponse(res, 200, {
      success: true,
      msg: "Sessions fetched successfully",
      data: sessions,
    });
  } catch (error: unknown) {
    if (isDevMode) console.error("[GET /chat/sessions ERROR]:", error);
    return normalResponse(res, 500, {
      success: false,
      msg: "Something went wrong. Please try again.",
      data: null,
    });
  }
};

export const GetAnalyticsHandler = async (req: AuthRequest, res: Response) => {
  try {
    const analytics = await getUserAnalytics(req.userId!);
    return normalResponse(res, 200, {
      success: true,
      msg: "Analytics fetched successfully",
      data: analytics,
    });
  } catch (error: any) {
    if (isDevMode) console.error("[GET /chat/analytics ERROR]:", error);
    return normalResponse(res, 500, {
      success: false,
      msg: "Could not load analytics right now.",
      data: null,
    });
  }
};
