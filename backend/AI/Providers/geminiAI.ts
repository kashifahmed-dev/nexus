import axios from "axios";
import { instructions } from "../instructions/main.Instructions.js";
import { HttpsProxyAgent } from "https-proxy-agent";
import { GeminiResponse } from "../Types.js";
import { GoogleGenAI, Modality } from "@google/genai";
import { extractJSON } from "../Parsers.js";
import {
  GEMINI_API_BGMI15,
  GEMINI_API_Don_Acc,
  GEMINI_API_Main_Acc,
  GEMINI_API_MYLIFE,
  GEMINI_API_K69,
  GEMINI_API_COLLGEWISE,
  GEMINI_API_DIALYUI,
  initializeKeys,
} from "../../EnvVariables.js";
import { Rotator } from "../Helper/keyRotator.js";
import { GeminiModelsTypes } from "../Types/AIProviders.js";
await initializeKeys();

export const GEMINI_API_KEYS = [
  GEMINI_API_Main_Acc,
  GEMINI_API_Don_Acc,
  GEMINI_API_BGMI15,
  GEMINI_API_MYLIFE,
  GEMINI_API_K69,
  GEMINI_API_COLLGEWISE,
  GEMINI_API_DIALYUI,
].filter(Boolean) as string[];

export const models = [
  "gemini-3.6-flash",
  "gemini-3.7-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.1-pro",
  "gemini-3.1-pro-preview",
  "gemini-3.1-flash-live-preview",
];

const geminiKeysRotator = new Rotator(GEMINI_API_KEYS, models, "Gemini");
const livegeminikeysRotator = new Rotator(
  GEMINI_API_KEYS,
  ["gemini-3.8-live"],
  "GEMINI LIVE",
);

type GeminiAICallOptions = {
  chatMessages: Array<{ role: string; content: string }>;
  retryCount: number;
  model: GeminiModelsTypes;
  instructionString: string;
  isJson: boolean;
  keyIndex?: number;
};

export const geminiAICall = async ({
  chatMessages,
  retryCount = 0,
  model,
  instructionString = instructions,
  isJson = true,
}: GeminiAICallOptions): Promise<GeminiResponse> => {
  if (retryCount >= geminiKeysRotator.totalKeys) {
    return {
      success: false,
      content: {
        cmd: "",
        msg: "All Gemini Keys Rate Limited!",
        workingon: "",
      },
    };
  }
  const Current_API_KEY = geminiKeysRotator.getNextKey();

  let targetModel = model || "gemini-3.5-flash-lite";
  if (targetModel === "gemini-3.1-pro") {
    targetModel = "gemini-3.1-pro-preview";
  }

  const MessageToAI = [
    {
      role: "system",
      content: instructionString,
    },
    ...chatMessages,
  ];
  try {
    const response = await axios.post(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      {
        model: targetModel,
        messages: MessageToAI,
        temperature: 0.5,
        ...(isJson && {
          response_format: {
            type: "json_object",
          },
        }),
      },
      {
        headers: {
          Authorization: `Bearer ${Current_API_KEY}`,
          "Content-Type": "application/json",
        },
      },
    );

    const messageContent = response.data.choices[0].message.content;
    let parsedContent;
    if (isJson) {
      try {
        parsedContent = extractJSON(messageContent);
      } catch {
        parsedContent = null;
      }
      if (!parsedContent || typeof parsedContent !== "object") {
        parsedContent = {
          cmd: "",
          msg: messageContent,
          workingon: "",
        };
      }
    } else {
      parsedContent = messageContent;
    }
    return {
      content: parsedContent,
      success: true,
    };
  } catch (error: any) {
    console.error("[GEMINI AI] API CALL FAILED");

    const status = error.response?.status;
    const errorStr =
      `${error.message || ""} ${JSON.stringify(error.response?.data || "")}`.toLowerCase();

    // 1. Guard: If prompt is physically too long for context window, DO NOT retry across keys!
    if (/context_length|too many tokens|maximum context/i.test(errorStr)) {
      return {
        success: false,
        content: {
          cmd: "",
          msg: "⚠️ Conversation exceeds model token limit. Please start a new chat!",
          workingon: "",
        },
      };
    }

    const errorCodes: number[] = [401, 403, 429, 500, 502, 503, 504];
    const isRetryableError =
      errorCodes.includes(status) ||
      /overloaded|busy|capacity|unavailable|quota|exhausted|timeout|econn/i.test(
        errorStr,
      ) ||
      error instanceof SyntaxError;

    if (isRetryableError && retryCount < geminiKeysRotator.totalKeys - 1) {
      console.warn(
        `[GEMINI AI] Service busy/rate-limited. Switching to next key (Attempt ${retryCount + 1}/${geminiKeysRotator.totalKeys})...`,
      );
      await new Promise((resolve) => setTimeout(resolve, 800));
      return geminiAICall({
        chatMessages,
        retryCount: retryCount + 1,
        model,
        instructionString,
        isJson,
      });
    }

    let userFriendlyMsg =
      "AI service encountered an unexpected error. Please try again.";

    if (error.response) {
      console.error("[GEMINI AI] Status:", error.response.status);
    } else {
      console.error("[GEMINI AI] Error:", error.message);
    }

    return {
      success: false,
      content: {
        cmd: "",
        msg: userFriendlyMsg,
        workingon: "",
      },
    };
  }
};

export const liveGeminiAICall = async ({
  chatMessages,
  retryCount = 0,
  model = "gemini-3.8-live",
  instructionString = instructions,
  isJson = true,
}: GeminiAICallOptions): Promise<GeminiResponse> => {
  if (retryCount >= livegeminikeysRotator.totalKeys) {
    return {
      success: false,
      content: {
        cmd: "",
        msg: "All Gemini Live Keys Rate Limited!",
        workingon: "",
      },
    };
  }
  const Current_API_KEY = livegeminikeysRotator.getNextKey();

  const ai = new GoogleGenAI({
    apiKey: Current_API_KEY,
  });

  return new Promise(async (resolve) => {
    let modelTurnText = "";
    let transcriptionText = "";

    try {
      const liveTargetModel = model || "gemini-3.8-live";

      // 1. Establish the real-time bidirectional session
      const session = await ai.live.connect({
        model: liveTargetModel,
        config: {
          systemInstruction: {
            parts: [{ text: instructionString }],
          },
          responseModalities: [Modality.AUDIO],
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: "Aoede",
              },
            },
          },
        },
        callbacks: {
          onopen: () => {},
          onmessage: (message: any) => {
            // Collect text transcription if available
            if (message.serverContent?.outputTranscription?.text) {
              transcriptionText +=
                message.serverContent.outputTranscription.text;
            }

            // Also check modelTurn parts for any text chunks
            if (message.serverContent?.modelTurn?.parts) {
              for (const part of message.serverContent.modelTurn.parts) {
                if (part.text) {
                  modelTurnText += part.text;
                }
              }
            }

            // Close session and resolve once the model completes its turn
            if (message.serverContent?.turnComplete) {
              session.close();
            }
          },
          onerror: (error: any) => {
            console.error("[GEMINI LIVE] Error:", error);
          },
          onclose: async (event: any) => {
            const textToParse =
              modelTurnText.trim() || transcriptionText.trim();

            let parsedContent: any;
            if (isJson) {
              try {
                parsedContent = extractJSON(textToParse);
              } catch {
                parsedContent = null;
              }
              if (!parsedContent || typeof parsedContent !== "object") {
                parsedContent = {
                  cmd: "",
                  msg: textToParse,
                  workingon: "",
                };
              }
            } else {
              parsedContent = textToParse;
            }

            resolve({
              content: parsedContent,
              success: Boolean(textToParse),
            });
          },
        },
      });

      // 2. Format chat messages into Live API turns
      const turns = chatMessages.map((msg) => ({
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

      // 3. Send turns to the active session
      await session.sendClientContent({
        turns,
        turnComplete: true,
      });
    } catch (error: any) {
      console.error("[GEMINI LIVE] Failed to execute call:", error);

      resolve({
        success: false,
        content: {
          cmd: "",
          msg: "Gemini Live AI service encountered an error. Please try again.",
          workingon: "",
        },
      });
    }
  });
};
