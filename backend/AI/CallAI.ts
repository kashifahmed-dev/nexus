import { geminiAICall, liveGeminiAICall } from "./Providers/geminiAI.js";
import {
  tokenRouterAICall,
  TokenRouterModelsTypes,
} from "./Providers/tokenRouterAI.js";
import { instructions as defaultInstructions } from "./instructions/main.Instructions.js";
import type { ChatMessageType, GeminiResponse } from "./Types.ts";
import {
  AIName,
  GeminiModelsTypes,
  modelsNames,
  TokenRouterModels,
} from "./Types/AIProviders.js";
import { ApiNexBond } from "./Providers/apinex_bond.js";
import { freeLLMGatewayCall } from "./Providers/freellm_gateway.js";
// import { localGeminiAICall } from "./Providers/localGeminiCall.js";

export type ModelType = {
  provider: AIName;
  name: modelsNames;
  isLiveModel?: boolean;
};

export type AIProviderType = "live" | "local";
export type AIProviderParams = {
  chatMessages: ChatMessageType[];
  session: string;
  userId?: string;
  instructions?: string;
  isJson?: boolean;
  isLiveModel?: boolean;
  modeltype?: AIProviderType;
  // Specific to Gemini / TokenRouter / Local Gemini
  retryCount?: number;
  model?: modelsNames;
};

export type UnifiedAIResponse = {
  cmd: string;
  msg: string;
  workingon: string;
  success: boolean;
  rawContent: any;
};
export const callAI = async (
  name: AIName,
  params: AIProviderParams,
): Promise<UnifiedAIResponse> => {
  const {
    chatMessages,
    instructions = defaultInstructions,
    isJson = true,
  } = params;

  if (name === "gemini") {
    const modelType = params.modeltype;
    let res: GeminiResponse = {} as GeminiResponse;

    const hasImageMessage = chatMessages.some((m: any) =>
      Array.isArray(m?.content),
    );

    try {
      if ((modelType === "live" || params.isLiveModel) && !hasImageMessage) {
        res = await liveGeminiAICall({
          chatMessages,
          retryCount: params.retryCount || 0,
          model: (params.model as GeminiModelsTypes) || "gemini-3.8-live",
          instructionString: instructions,
          isJson: isJson,
        });
      } else {
        // Default to API GEMINI
        res = await geminiAICall({
          chatMessages,
          retryCount: params.retryCount || 0,
          model: (params.model as GeminiModelsTypes) || "gemini-3.5-flash-lite",
          instructionString: instructions,
          isJson: isJson,
        });
      }
    } catch (err: any) {
      console.warn(
        `[GEMINI CALL ERROR] Failed with modelType '${modelType}':`,
        err?.message || err,
      );
      res = { success: false } as GeminiResponse;
    }

    // Fallback if primary call was unsuccessful
    if (!res || !res.success) {
      // 1. Try Gemini 3.8 Live first (only for text turns, never with multimodal images)
      if (
        !params.isLiveModel &&
        params.model !== "gemini-3.8-live" &&
        !hasImageMessage
      ) {
        console.warn("[GEMINI FALLBACK] Retrying with Gemini 3.8 Live...");
        try {
          res = await liveGeminiAICall({
            chatMessages,
            model: "gemini-3.8-live",
            instructionString: instructions,
            retryCount: params.retryCount || 0,
            isJson: isJson,
          });
        } catch (liveErr: any) {
          console.warn(
            "[GEMINI LIVE FALLBACK ERROR]:",
            liveErr?.message || liveErr,
          );
        }
      }

      // 2. Tier 2 Fallback: Apinex Bond
      if (!res || !res.success) {
        console.warn("[GEMINI FALLBACK] Retrying with Tier 2: Apinex Bond...");
        try {
          const apinexRes = await ApiNexBond({
            chatMessages,
            instructionString: instructions,
            isJson: isJson,
            model: params.model,
          });
          res = {
            success: apinexRes.success,
            content: apinexRes.content,
          } as GeminiResponse;
        } catch (apErr: any) {
          console.error("[APINEX FALLBACK ERROR]:", apErr?.message || apErr);
        }
      }

      // 3. Tier 3 Fallback: FreeLLMAPI Gateway on Render
      if (!res || !res.success) {
        console.warn(
          "[GEMINI/APINEX FALLBACK] Retrying with Tier 3: FreeLLMAPI Gateway...",
        );
        try {
          const freeLLMRes = await freeLLMGatewayCall({
            chatMessages,
            instructionString: instructions,
            isJson: isJson,
          });
          res = {
            success: freeLLMRes.success,
            content: freeLLMRes.content,
          } as GeminiResponse;
        } catch (freeLLMErr: any) {
          console.error(
            "[FREELLM GATEWAY FALLBACK ERROR]:",
            freeLLMErr?.message || freeLLMErr,
          );
        }
      }
    }

    const actualContent = res.content || {};

    let cmd = "";
    let msg = "";
    let workingon = "";

    const contentObj = actualContent as any;
    if (typeof actualContent === "string") {
      msg = actualContent;
    } else if (actualContent && typeof actualContent === "object") {
      cmd = contentObj.cmd || "";
      msg = contentObj.msg || contentObj.message || contentObj.text || "";
      workingon =
        contentObj.workingon ||
        contentObj.workingOn ||
        contentObj.working_on ||
        "";
    }

    return {
      cmd,
      msg,
      workingon,
      success: res.success ?? false,
      rawContent: actualContent,
    };
  }
  if (name === "apinex") {
    let res: { success: boolean; content: any } = await ApiNexBond({
      chatMessages,
      instructionString: instructions,
      isJson: true,
      model: params.model,
    });

    // Fallback to Tier 3 FreeLLMAPI Gateway if Apinex fails
    if (!res || !res.success) {
      console.warn(
        "[APINEX FALLBACK] Retrying with Tier 3: FreeLLMAPI Gateway...",
      );
      try {
        const freeLLMRes = await freeLLMGatewayCall({
          chatMessages,
          instructionString: instructions,
          isJson: true,
        });
        res = {
          success: freeLLMRes.success,
          content: freeLLMRes.content,
        };
      } catch (freeLLMErr: any) {
        console.error(
          "[FREELLM GATEWAY FALLBACK ERROR]:",
          freeLLMErr?.message || freeLLMErr,
        );
      }
    }

    const actualContent = res.content || {};
    return {
      cmd: actualContent.cmd || "",
      msg: actualContent.msg || "",
      workingon: actualContent.workingon || "",
      success: res.success ?? false,
      rawContent: actualContent,
    };
  }

  if (name === "freellm") {
    const res = await freeLLMGatewayCall({
      chatMessages,
      instructionString: params.instructions || instructions,
      isJson: true,
    });
    const actualContent = res.content || {};
    return {
      cmd: actualContent.cmd || "",
      msg: actualContent.msg || "",
      workingon: actualContent.workingon || "",
      success: res.success ?? false,
      rawContent: actualContent,
    };
  }

  if (name === "tokenrouter") {
    const res = await tokenRouterAICall({
      chatMessages,
      retryCount: params.retryCount || 0,
      model:
        (params.model as TokenRouterModelsTypes) || "qwen/qwen3.8-max-free",
      instructionString: instructions,
      isJson: true,
    });
    const actualContent = res.content || {};

    return {
      cmd: actualContent.cmd || "",
      msg: actualContent.msg || "",
      workingon:
        (actualContent as any)?.workingon ||
        (actualContent as any)?.workingOn ||
        (actualContent as any)?.working_on ||
        "",
      success: res.success,
      rawContent: actualContent,
    };
  }

  throw new Error(`AI Provider '${name}' is not supported.`);
};
