import { ExecutorAgentInit } from "./executor.agent.js";

export interface AgentsRegistryParams {
  deviceName?: string;
  userContext?: string;
  maxSteps?: number;
}

export const agentsInit = (params: AgentsRegistryParams = {}) => {
  return {
    executor: ExecutorAgentInit(params),
  };
};

export type AgentsRegistry = ReturnType<typeof agentsInit>;
export { ExecutorAgentInit };
