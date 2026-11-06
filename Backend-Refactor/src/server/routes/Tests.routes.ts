import { Router, Request, Response } from "express";
import { ChatMessageType } from "../../AI/Types/chat.types.js";
import { providers } from "../../AI/Providers/providers.data.js";

const router = Router();

router.post("/apicall", async (req: Request, res: Response) => {
  try {
    const { content, provider = "gemini", model, systemPrompt } = req.body;

    if (!content) {
      return res.status(400).json({
        success: false,
        message: "Field 'content' is required in request body.",
      });
    }

    const tempChatMessages: ChatMessageType[] = [
      { role: "user", content: String(content) },
    ];

    const targetProvider = (
      provider in providers ? provider : "gemini"
    ) as keyof typeof providers;

    return;
  } catch (err: any) {
    console.error("[TEST ROUTE ERROR]:", err);
    return res.status(500).json({
      success: false,
      error: err?.message || "Internal Test Route Error",
    });
  }
});

export default router;
