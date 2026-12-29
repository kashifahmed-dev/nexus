// 1. Universal Tool Call Shape (Gemini & FreeLLM dono ke liye common)
export interface NormalizedToolCall {
  name: string; // e.g. "terminal", "search_app", "memory_write"
  args: Record<string, any>; // e.g. { command: "dir", task_goal: "List files" }
}

// 2. AI Normalized Response (Loop ko jo milta hai)
export interface AIResponse {
  text?: string; // Plain text reply (jab done ho ya intermediate message ho)
  toolCalls: NormalizedToolCall[]; // Tools to execute
  isComplete: boolean; // true agar task finish ho gaya
  rawContent?: any; // Provider ka original payload (debugging/history)
  error?: string;
}

// 3. Raw AI Response Schema (AI jo JSON output bhejega)
export interface AIResponseSchema {
  done: boolean; // true: kaam khatam, false: tool chalana hai
  message: string; // user ko status update ya final answer
  tool: string | null; // e.g. "terminal", "search" (null jab done: true)
  args: Record<string, any>; // tool parameters (object) ya raw string
  task_goal?: string; // goal description if long-running task detaches
  timeout?: number; // command execution timeout seconds me (default: 30)
}

// 4. Tool Execution Output (Terminal / Memory / Screen ka result)
export interface ToolResult {
  toolName: string;
  success: boolean;
  output: string;
  imageBase64?: string;
  imageId?: string;
  deviceId?: string;
  error?: string;
}

export interface ToolSchema {
  name: string;
  description: string;
  params?: string; // Text format for custom system prompt
  inputSchema?: Record<string, any>; // Official MCP JSON Schema / Zod shape
  example: string;
  showInUI?: boolean;
  skills?: string;
  callFunc: (args: any, ctx?: ToolContext) => Promise<any>; // Universal handler (both Agent & MCP use this!)
}
export type ToolName =
  | "terminal"
  | "search"
  | "launch_app"
  | "display_content"
  | "search_app"
  | "system_info"
  | "task_list"
  | "task_log"
  | "task_kill"
  | "task_input"
  | "read_file"
  | "write_file"
  | "edit_file"
  | "grep_search";

export interface ToolContext {
  runId: string;
  userId?: string;
  deviceId?: string;
  signal?: AbortSignal;
}
