import { buildExecutorPrompt } from "../instructions/agents/executor.agent.instructions.js";
import { getTools } from "../Tools/main.tool.js";
import { Agent } from "./agent.base.js";
import { ExecutorAgentOptions } from "./type.js";

export const ExecutorAgentInit = (
  options: ExecutorAgentOptions = {},
): Agent => {
  const deviceName = options.deviceName || "Windows PC";
  const maxSteps = options.maxSteps || 15;

  const systemPrompt = buildExecutorPrompt({
    deviceName,
    maxSteps,
  });

  return new Agent({
    name: "executor",
    systemPrompt,
    tools: getTools(),
    models: options.models || [
      "gemini-3.8-live",
      "qwen/qwen3.8-27b",
      "auto:fast",
      "auto:smart",
      "gemini-flash-lite-latest",
    ],
    mainGoal:
      "Execute user requests across available system tools and sub-agents",
    config: { json: true, fastResponse: false },
    params: "{ request: string }",
  });
};
