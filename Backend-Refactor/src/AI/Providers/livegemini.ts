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
  usageMetadata?: any;
  error?: string;
}

/**
 * Executes a real-time turn with Google Gemini Live API (gemini-3.8-live).
 * Uses Bidi Streaming with audio transcription to provide unlimited throughput.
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

  return new Promise((resolve) => {
    let usageMetadata: any = undefined;
    let transcriptionText = "";
    let modelTurnText = "";
    let isResolved = false;

    // Safety timeout: 20 seconds max per turn
    const timeoutHandle = setTimeout(() => {
      if (!isResolved) {
        isResolved = true;
        const result = transcriptionText.trim() || modelTurnText.trim();
        resolve({
          text: result,
          success: Boolean(result),
          error: result ? undefined : "Gemini Live turn timed out (20s)",
        });
      }
    }, 20000);

    const safeResolve = (text: string, success: boolean, error?: string) => {
      if (isResolved) return;
      isResolved = true;
      clearTimeout(timeoutHandle);
      resolve({ text, success, error, usageMetadata });
    };

    (async () => {
      try {
        const session = await ai.live.connect({
          model: targetModel,
          config: {
            systemInstruction: options.systemPrompt
              ? { parts: [{ text: options.systemPrompt }] }
              : undefined,
            // Gemini 3.8 Live requires Modality.AUDIO with outputAudioTranscription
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
              if (message.usageMetadata) {
                usageMetadata = message.usageMetadata;
              }
              // Collect real-time audio transcription text
              if (message.serverContent?.outputTranscription?.text) {
                transcriptionText +=
                  message.serverContent.outputTranscription.text;
              }

              // Collect any direct model turn text parts
              if (message.serverContent?.modelTurn?.parts) {
                for (const part of message.serverContent.modelTurn.parts) {
                  if (part.text) {
                    modelTurnText += part.text;
                  }
                }
              }

              // When model completes turn, resolve immediately
              if (message.serverContent?.turnComplete) {
                const finalResult =
                  transcriptionText.trim() || modelTurnText.trim();
                safeResolve(finalResult, Boolean(finalResult));
                try {
                  session.close();
                } catch {
                  // Ignore socket closing errors
                }
              }
            },
            onerror: (error: any) => {
              console.error("[GEMINI LIVE] WebSocket Error:", error);
              safeResolve(
                transcriptionText.trim() || modelTurnText.trim(),
                false,
                error?.message || "WebSocket encountered an error",
              );
            },
            onclose: (closeEvent: any) => {
              const finalResult =
                transcriptionText.trim() || modelTurnText.trim();
              safeResolve(
                finalResult,
                Boolean(finalResult),
                finalResult
                  ? undefined
                  : closeEvent?.reason || "Connection closed without output",
              );
            },
          },
        });

        //  Format chat messages into Gemini Live turns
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

        //  Send client content turns to active Live session
        await session.sendClientContent({
          turns,
          turnComplete: true,
        });
      } catch (error: any) {
        console.error(
          "[GEMINI LIVE] Connection Failed:",
          error?.message || error,
        );
        safeResolve(
          "",
          false,
          error?.message || "Failed to connect to Gemini Live API",
        );
      }
    })();
  });
};
