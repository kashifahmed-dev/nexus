import { GoogleGenAI, Modality } from "@google/genai";
import { env } from "../../../configs/env.config.js";
import { ChatMessageType } from "../Types/chat.types.js";

export interface LiveGeminiOptions {
  chatMessages: ChatMessageType[];
  systemPrompt?: string;
  model?: string;
  voiceName?: string;
}

export interface LiveGeminiResponse {
  text: string;
  success: boolean;
  error?: string;
}

/**
 * Executes a real-time bidirectional WebSocket turn with Google Gemini Live API.
 * Uses `@google/genai` ai.live.connect for ultra-low latency response.
 */
export const liveGeminiCall = async (
  options: LiveGeminiOptions,
): Promise<LiveGeminiResponse> => {
  const apiKey = env.GEMINI_API_KEY;
  const targetModel = options.model || "gemini-3.8-live";

  if (!apiKey) {
    return {
      text: "",
      success: false,
      error: "GEMINI_API_KEY is not defined in environment variables.",
    };
  }

  const ai = new GoogleGenAI({ apiKey });

  return new Promise(async (resolve) => {
    let modelTurnText = "";
    let transcriptionText = "";

    try {
      // 1. Establish the real-time bidirectional WebSocket session
      const session = await ai.live.connect({
        model: targetModel,
        config: {
          systemInstruction: options.systemPrompt
            ? { parts: [{ text: options.systemPrompt }] }
            : undefined,
          responseModalities: [Modality.AUDIO],
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: options.voiceName || "Aoede",
              },
            },
          },
        },
        callbacks: {
          onopen: () => {},
          onmessage: (message: any) => {
            // Collect transcription text
            if (message.serverContent?.outputTranscription?.text) {
              transcriptionText +=
                message.serverContent.outputTranscription.text;
            }

            // Collect direct model text parts
            if (message.serverContent?.modelTurn?.parts) {
              for (const part of message.serverContent.modelTurn.parts) {
                if (part.text) {
                  modelTurnText += part.text;
                }
              }
            }

            // Close session when model finishes its turn
            if (message.serverContent?.turnComplete) {
              session.close();
            }
          },
          onerror: (error: any) => {
            console.error("[GEMINI LIVE] WebSocket Error:", error);
          },
          onclose: () => {
            const finalResult =
              modelTurnText.trim() || transcriptionText.trim();
            resolve({
              text: finalResult,
              success: Boolean(finalResult),
            });
          },
        },
      });

      // 2. Format chat messages into Gemini Live turns
      const turns = options.chatMessages.map((msg) => ({
        role:
          msg.role === "assistant"
            ? "model"
            : msg.role === "system"
              ? "user"
              : msg.role,
        parts: [
          {
            text:
              typeof msg.content === "string"
                ? msg.content
                : JSON.stringify(msg.content),
          },
        ],
      }));

      if (turns.length === 0) {
        turns.push({ role: "user", parts: [{ text: "Hello" }] });
      }

      // 3. Send client content turns to active Live session
      await session.sendClientContent({
        turns,
        turnComplete: true,
      });
    } catch (error: any) {
      console.error(
        "[GEMINI LIVE] Connection Failed:",
        error?.message || error,
      );
      resolve({
        text: "",
        success: false,
        error: error?.message || "Failed to connect to Gemini Live API",
      });
    }
  });
};
