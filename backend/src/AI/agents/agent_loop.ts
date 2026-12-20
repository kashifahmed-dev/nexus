import { ChatMessageType } from "../Types/chat.types.js";
import { AIResponse, NormalizedToolCall } from "../Types/main.types.js";
import { AgentInstance } from "./type.js";
import { callAI } from "../main.ai.call.js";
import { WorkingOnStore } from "../../stores/workingonStore.store.js";
import { getDailyTokenUsage } from "../Token_Expense/Token.calculator.js";

export interface AgentLoopOptions {
  agent: AgentInstance;
  messages: ChatMessageType[];
  maxTurns?: number;
  onToolCall?: (
    toolCall: NormalizedToolCall,
    aiMessage?: string,
  ) => Promise<string>;
  onStepProgress?: (step: number, action: string) => void;
  signal?: AbortSignal;
  userId?: string;
}

export interface AgentLoopResult {
  isComplete: boolean;
  finalMessage: string;
  turns: number;
  history: ChatMessageType[];
  lastResponse?: AIResponse;
}

export const runAgentLoop = async (
  options: AgentLoopOptions,
): Promise<AgentLoopResult> => {
  const { agent, onToolCall, onStepProgress, signal } = options;
  const maxTurns = options.maxTurns || agent.maxSteps || 15;
  const history: ChatMessageType[] = [...options.messages];

  let turns = 0;
  let isComplete = false;
  let finalMessage = "";
  let lastResponse: AIResponse | undefined;

  while (!isComplete && turns < maxTurns) {
    if (signal?.aborted) {
      finalMessage = "Agent execution stopped by user.";
      break;
    }

    if (options.userId) {
      try {
        const usage = await getDailyTokenUsage(options.userId);
        if (usage.remaining <= 0) {
          finalMessage =
            "Daily AI token limit reached (1,000,000). Please try again after UTC midnight.";
          break;
        }
      } catch (err) {
        console.warn("[TOKENS] Loop check skipped due to Redis error:", err);
      }
    }

    turns++;
    onStepProgress?.(turns, `Step ${turns} of ${maxTurns} executing...`);

    // 1. Call AI for this turn
    const response = await callAI({
      role: agent.role,
      messages: history,
      systemPrompt: agent.systemPrompt,
      models: agent.models,
      isJson: agent.isJson,
      userId: options.userId,
    });

    lastResponse = response;

    //  Check if Done
    if (
      response.isComplete ||
      !response.toolCalls ||
      response.toolCalls.length === 0
    ) {
      isComplete = true;
      finalMessage = response.text || "";
      break;
    }

    // 3. Process Tool Call
    const toolCall = response.toolCalls[0];
    onStepProgress?.(turns, `Executing tool: ${toolCall.name}`);

    // Append Assistant's tool call to history
    history.push({
      role: "assistant",
      content: JSON.stringify({
        done: false,
        tool: toolCall.name,
        args: toolCall.args,
        message: response.text,
      }),
    });

    // 4. Execute tool via callback or default handler
    let toolResult = "";
    if (onToolCall) {
      try {
        toolResult = await onToolCall(toolCall, response.text);
      } catch (err: any) {
        toolResult = `Tool Error: ${err?.message || err}`;
      }
    } else {
      toolResult = `Tool ${toolCall.name} queued for execution: ${JSON.stringify(toolCall.args)}`;
    }

    // 5. Append Tool Result to history for the next turn
    history.push({
      role: "user",
      content: `[TOOL_RESULT for ${toolCall.name}]:\n${toolResult}`,
    });
  }

  return {
    isComplete,
    finalMessage: finalMessage || lastResponse?.text || "",
    turns,
    history,
    lastResponse,
  };
};
