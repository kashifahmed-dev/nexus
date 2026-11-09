import { ExecutorAgentInit } from "./executor.agent.js";
import { SummarizerInit } from "./summarizer.agent.js";

export const agentsInit = (params: any = {}) => {
  return {
    executor: ExecutorAgentInit(params),
    summarizer: SummarizerInit(params),
  };
};

export type AgentsRegistry = ReturnType<typeof agentsInit>;
export { ExecutorAgentInit };
