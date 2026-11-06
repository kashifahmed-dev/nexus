import { buildExecutorPrompt } from "../instructions/agents/executor.agent.instructions.js";
import { AgentInstance, ExecutorAgentOptions } from "./type.js";

export const ExecutorAgentInit = (
  options: ExecutorAgentOptions = {},
): AgentInstance => {
  const deviceName = options.deviceName || "Windows PC";
  const maxSteps = options.maxSteps || 15;

  const systemPrompt = buildExecutorPrompt({
    deviceName,
    maxSteps,
  });

  return {
    name: "executor",
    role: "executor",
    systemPrompt,
    models: options.models || ["gemini-3.8-live", "auto:fast"],
    maxSteps,
    isJson: true,
  };
};
