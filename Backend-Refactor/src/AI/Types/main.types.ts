

// 2. Universal Tool Call Shape (Gemini & FreeLLM dono ke liye common)
export interface NormalizedToolCall {
  name: string; // e.g. "run_command", "search_app", "memory_write"
  args: Record<string, any>; // e.g. { command: "dir", reason: "Listing files" }
}

// 3. AI Normalized Response (Loop ko jo milta hai)
export interface AIResponse {
  text?: string; // Plain text reply (jab done ho ya intermediate message ho)
  toolCalls: NormalizedToolCall[]; // Tools to execute
  isComplete: boolean; // true agar task finish ho gaya
  rawContent?: any; // Provider ka original payload (debugging/history)
  error?: string;
}

// 4. Tool Execution Output (Terminal / Memory / Screen ka result)
export interface ToolResult {
  toolName: string;
  success: boolean;
  output: string;
  imageBase64?: string;
  image?: string;
  error?: string;
}
