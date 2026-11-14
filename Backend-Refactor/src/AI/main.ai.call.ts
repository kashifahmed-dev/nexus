import { ProvidersName } from "./Types/aiproviders.types.js";
import { ChatMessageType } from "./Types/chat.types.js";
import {
  AIResponse,
  AIResponseSchema,
  NormalizedToolCall,
} from "./Types/main.types.js";
import { ProviderInit } from "./Providers/main.provider.js";
import { Providers } from "./Providers/providers.data.js";

export type AgentRole = "executor" | "summarizer" | "researcher" | "planner";

export interface CallAIOptions {
  messages: ChatMessageType[];
  role?: AgentRole;
  systemPrompt?: string;
  models?: string[];
  isJson?: boolean;
}

// 🎯 Find provider instance dynamically using includes (Zero hardcoding!)
export function getProviderByModel(
  modelName: string,
): ProviderInit<any> | undefined {
  return (Object.values(Providers) as ProviderInit<any>[]).find((provider) =>
    provider.models.includes(modelName as any),
  );
}

// Helper: Safely parse JSON or fallback to text
export function parseResponse(raw: any): AIResponse {
  let text =
    raw?.data?.choices?.[0]?.message?.content ??
    raw?.choices?.[0]?.message?.content ??
    raw?.text ??
    raw;

  if (typeof text !== "string") {
    text = JSON.stringify(text);
  }

  const clean = text
    .replace(/^```(?:json)?\r?\n?/, "")
    .replace(/\r?\n?```$/, "")
    .trim();

  let data: AIResponseSchema;
  try {
    data = JSON.parse(clean);
  } catch {
    try {
      // 🛡️ Fix unescaped Windows paths (single backslash not preceded by another backslash)
      const fixed = clean.replace(
        /(?<!\\)\\([A-Za-z0-9_\s.-])/g,
        (match: object, char: string) => {
          if (["b", "f", "n", "r", "t", "u"].includes(char)) return match;
          return "\\\\" + char;
        },
      );
      data = JSON.parse(fixed);
    } catch {
      console.warn("⚠️ [JSON PARSE FAIL] Falling back to text mode.");
      return {
        text: clean,
        isComplete: true,
        toolCalls: [],
        rawContent: raw,
      };
    }
  }

  try {
    const toolCalls: NormalizedToolCall[] = [];

    if (!data.done && data.tool) {
      let toolArgs: Record<string, any> = {};

      if (typeof data.args === "object" && data.args !== null) {
        toolArgs = {
          ...data.args,
          task_goal: data.args.task_goal ?? data.task_goal ?? data.args.goal,
          timeout: data.timeout ?? data.args.timeout ?? 30,
        };
      } else if (typeof data.args === "string") {
        toolArgs = {
          command: data.args,
          task_goal: data.task_goal,
          timeout: data.timeout ?? 30,
        };
      }

      toolCalls.push({
        name: data.tool,
        args: toolArgs,
      });
    }

    return {
      text: data.message || (!toolCalls.length ? clean : ""),
      isComplete: data.done === true || toolCalls.length === 0,
      toolCalls,
      rawContent: raw,
    };
  } catch {
    return {
      text: clean,
      isComplete: true,
      toolCalls: [],
      rawContent: raw,
    };
  }
}

export async function callAI(options: CallAIOptions): Promise<AIResponse> {
  const role = options.role || "executor";
  const isJson = options.isJson || role === "executor";

  const defaultModels: Record<AgentRole, string[]> = {
    executor: ["gemini-3.8-live", "auto:fast"],
    summarizer: ["gemini-3.5-flash", "auto:balanced"],
    planner: ["auto:smart", "gemini-3.5-flash"],
    researcher: ["auto:balanced", "gemini-3.5-flash"],
  };

  const modelChain =
    options.models && options.models.length > 0
      ? options.models
      : defaultModels[role] || ["auto:fast"];

  for (const model of modelChain) {
    const providerInstance = getProviderByModel(model);
    if (!providerInstance) continue;

    try {
      const res = await providerInstance.requestCall({
        messages: options.messages,
        model,
        systemPrompt: options.systemPrompt,
        isJson,
      });

      if (res) {
        return parseResponse(res);
      }
    } catch (err: any) {
      console.warn(
        `[Fallback] Model ${model} (${providerInstance.provider}) failed:`,
        err?.response?.data?.error?.message || err?.message || err,
        `- Trying next model in chain...`,
      );
    }
  }

  return {
    text: "Something Went Wrong Please try again later",
    isComplete: true,
    toolCalls: [],
    error: "ALL_MODELS_FAILED",
  };
}
