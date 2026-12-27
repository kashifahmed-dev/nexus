export interface McpTokenData {
  token: string;
  expiresAt: number | null;
}

export type ClientTab = "claude" | "cursor" | "antigravity";

export type CopiedType = "oauth" | "url" | "config" | "prompt" | null;
