import { AllModelsNames } from "../Types/aiproviders.types.js";
import { ToolSchema } from "../Types/main.types.js";
import { Agent } from "./agent.base.js";

export interface ExecutorAgentOptions {
  deviceName?: string;
  userContext?: string;
  maxSteps?: number;
  models?: AllModelsNames[];
}
export interface SummarizerAgentOptions {
  models?: AllModelsNames[];
}
export interface ImageSummarizerAgentOptions {
  models?: AllModelsNames[]; // vision models
}
export interface AgentInstance {
  name: string;
  role: "executor" | "summarizer" | "planner" | "researcher";
  systemPrompt: string;
  models: AllModelsNames[];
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
//Class Agent Types...
export type WorkLoopConfig = {
  request: string;
  imageBase64?: string;
  goal?: string;
  userContext?: string;
  runId?: string;
  signal?: AbortSignal;
  parentAgent?: string;
  callStack?: string[];
};
export type AgentConfigs = {
  systemPrompt?: string;
  tools?: ToolSchema[];
  permissions?: AgentPermissions | string | string[];
  config?: { json: boolean; fastResponse: boolean };
  models?: AllModelsNames[];
  mainGoal?: string;
  agents?: Agent[];
  name?: string;
  params?: string;
};
