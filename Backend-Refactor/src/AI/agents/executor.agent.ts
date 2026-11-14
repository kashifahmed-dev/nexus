import { buildExecutorPrompt } from "../instructions/agents/executor.agent.instructions.js";
import { getTools } from "../Tools/main.tool.js";
import { Agent } from "./index.js";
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
    models: options.models || ["gemini-3.8-live", "auto:fast"],
    mainGoal: "Execute user requests across available system tools and sub-agents",
    config: { json: true, fastResponse: false },
    params: "{ request: string }",
  });
};
