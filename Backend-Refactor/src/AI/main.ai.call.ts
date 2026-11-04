import axios from "axios";
import { ProviderModelMap, ProvidersName } from "./Types/aiproviders.types.js";
import { ChatMessageType } from "./Types/chat.types.js";
import {
  AIResponse,
  AIResponseSchema,
  NormalizedToolCall,
} from "./Types/main.types.js";
import { providers } from "./Providers/providers.data.js";

export type AICallType = "TEXT" | "AUDIO" | "IMAGE";

export interface AICallConfig {
  model?: string;
  provider?: ProvidersName;
  type?: AICallType;
  role?: "planner" | "executor" | "summarizer";
}
type ExecutionChain = { provider: ProvidersName; model: string };
export class AICall {
  private callType: AICallType;
  private defaultModel: string;
  private defaultProvider: ProvidersName;
  private role: "planner" | "executor" | "summarizer";
  private executionChain: ExecutionChain[] = [];

  constructor(config?: AICallConfig) {
    this.callType = config?.type ?? "TEXT";
    this.role = config?.role ?? "executor";
    this.defaultProvider = config?.provider ?? "freellm";
    this.defaultModel = config?.model ?? "auto:fast";

    // Standard Fallback Chain (Primary first, fir baaki safety nets)
    const baseList: ExecutionChain[] = [
      { provider: this.defaultProvider, model: this.defaultModel },
      { provider: "freellm", model: "auto:fast" },
      { provider: "apinex", model: "free/deepseek-v4.1-flash" },
      { provider: "gemini", model: "gemini-3.5-flash" },
    ];
    // Unique providers filter
    this.executionChain = baseList.filter(
      (v, i, a) =>
        a.findIndex((t) => t.provider === v.provider && t.model === v.model) ===
        i,
    );
  }

  public async normalizeResponse(res: any): Promise<AIResponse> {
    // 1. Raw text extract karna
    let content = res?.choices?.[0]?.message?.content ?? res;
    if (typeof content !== "string") {
      content = JSON.stringify(content);
    }

    // 2. Markdown fences hatana (```json ... ```)
    let clean = content.trim();
    if (clean.startsWith("```")) {
      clean = clean
        .replace(/^```(?:json)?\r?\n?/, "")
        .replace(/\r?\n?```$/, "")
        .trim();
    }

    try {
      // 3. AIResponseSchema parse karna
      const parsed: AIResponseSchema = JSON.parse(clean);
      const toolCalls: NormalizedToolCall[] = [];

      // 4. Agar done: false hai aur tool diya hai -> ToolCall banao
      if (!parsed.done && parsed.tool) {
        let toolArgs: Record<string, any> = {};

        if (typeof parsed.args === "object" && parsed.args !== null) {
          toolArgs = {
            ...parsed.args,
            isDaemon: parsed.isDaemon ?? parsed.args.isDaemon ?? false,
            timeout: parsed.timeout ?? parsed.args.timeout ?? 30,
          };
        } else if (typeof parsed.args === "string") {
          toolArgs = {
            command: parsed.args,
            isDaemon: Boolean(parsed.isDaemon),
            timeout: parsed.timeout ?? 30,
          };
        }

        toolCalls.push({
          name: parsed.tool,
          args: toolArgs,
        });
      }

      return {
        text: parsed.message || (!toolCalls.length ? clean : ""),
        toolCalls,
        isComplete: parsed.done === true || toolCalls.length === 0,
        rawContent: res,
      };
    } catch {
      // 5. Fallback: Agar AI ne JSON nahi balki direct plain text diya
      return {
        text: clean,
        toolCalls: [],
        isComplete: true,
        rawContent: res,
      };
    }
  }

  public async callSecurely(options: {
    chatMessages: ChatMessageType[];
    systemPrompt?: string;
    role?: "planner" | "executor" | "summarizer";
    model?: string;
    provider?: ProvidersName;
  }): Promise<AIResponse> {
    const activeRole = options.role ?? this.role;

    // User/Frontend defined model override (e.g. Summarizer ke liye)
    let chain = this.executionChain;
    if (options.model) {
      const customProvider = options.provider ?? this.defaultProvider;
      chain = [
        { provider: customProvider, model: options.model },
        ...this.executionChain.filter((c) => c.model !== options.model),
      ];
    }

    // Fallback loop: Ek fail hua toh agle par switch
    for (const step of chain) {
      try {
        const targetProvider = providers[step.provider];

        const res = await targetProvider.request({
          model: step.model,
          messages: [
            ...(options.systemPrompt
              ? [{ role: "system", content: options.systemPrompt }]
              : []),
            ...options.chatMessages,
          ],
          temperature: 0.5,
          ...(activeRole === "executor"
            ? { response_format: { type: "json_object" } }
            : {}),
        });

        if (res?.data) {
          return this.normalizeResponse(res.data);
        }
      } catch (err: any) {
        console.warn(
          `[FALLBACK] ${step.provider} (${step.model}) failed. Trying next in chain...`,
        );
      }
    }

    // Agar poori chain fail ho jaye (Extreme emergency)
    return {
      text: "Fail to Call the AI Try again in few moments",
      toolCalls: [],
      isComplete: true,
      error: "CHAIN_EXHAUSTED",
    };
  }
}
