import { ToolSchema } from "../Types/main.types.js";
import { Agent } from "./index.js";

export interface ExecutorAgentOptions {
  deviceName?: string;
  userContext?: string;
  maxSteps?: number;
  models?: string[];
}
export interface SummarizerAgentOptions {
  models?: string[];
}
export interface ImageSummarizerAgentOptions {
  models: ["gemini-3.5-flash-lite", "auto:balance"]; // vision models only
}
export interface AgentInstance {
  name: string;
  role: "executor" | "summarizer" | "planner" | "researcher";
  systemPrompt: string;
  models: string[];
  maxSteps: number;
  isJson: boolean;
}
export interface AgentPermissions {
  allowed?: string[];
  not_allowed?: string[];
  need_approval?: string[];
}

export interface buildInstructionsConfig {
  mainInstructions: string;
  goal?: string;
  agents?: Agent[];
  tools?: ToolSchema[];
  permissions?: AgentPermissions;
  userContext?: string;
  parentAgent?: string;
  parentQuery?: string;
}
