import { ExecutorAgentInit } from "./executor.agent.js";
import { SummarizerInit, imageSummarizerInit } from "./summarizer.agent.js";

export const agentsInit = () => {
  return {
    executor: ExecutorAgentInit(),
    summarizer: SummarizerInit(),
    imageSummarizer: imageSummarizerInit(),
  };
};
export type AgentsRegistry = ReturnType<typeof agentsInit>;
let registry: AgentsRegistry | undefined;
export const getAgents = (): AgentsRegistry => (registry ??= agentsInit());
export { ExecutorAgentInit };
