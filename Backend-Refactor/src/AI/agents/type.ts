export interface ExecutorAgentOptions {
  deviceName?: string;
  userContext?: string;
  maxSteps?: number;
  models?: string[];
}
export interface SummarizerAgentOptions {
  models?: string[];
}
export interface AgentInstance {
  name: string;
  role: "executor" | "summarizer" | "planner" | "researcher";
  systemPrompt: string;
  models: string[];
  maxSteps: number;
  isJson: boolean;
}
