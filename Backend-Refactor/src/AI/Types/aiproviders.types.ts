import { ChatMessageType } from "./chat.types.js";

// 1. Providers
export type ProvidersName =
  | "gemini"
  | "tokenrouter"
  | "apinex"
  | "freellm"
  | "gemini_live";

// 2. Gemini Models
export type GeminiModel =
  | "gemini-3.7-flash"
  | "gemini-3.6-flash"
  | "gemini-3.5-flash"
  | "gemini-3.5-flash-lite"
  | "gemini-3.1-flash-lite"
  | "gemini-3.1-pro"
  | "gemini-3.1-pro-preview"
  | "gemini-3.1-flash-live-preview"
  | "gemini-3.8-live";

// 3. TokenRouter Models
export type TokenRouterModel =
  | "qwen/qwen3.8-max-free"
  | "google/gemini-2.0-flash-exp-image-preview"
  | "google/gemini-2.0-flash-exp-video-preview-09-2024"
  | "mistralai/mistral-large-2407"
  | "openai/gpt-oss-20b-instruct-20241022"
  | "google/nano-banana-128b-1218";

// 4. ApiNex Models
export type ApiNexModel =
  | "free/deepseek-v4-pro-0813"
  | "free/deepseek-v4.1-flash"
  | "free/gemini-3.8-flash"
  | "free/gpt-6-luna"
  | "free/glm-5.3"
  | "free/glm-5.3-flash"
  | "free/glm-5.3-flashx"
  | "free/minimax-m3.1-flash"
  | "free/mimo-v2.6-pro"
  | "free/muse-spark-1.3"
  | "free/jev-1.13";

// Optional future subscription models
export type ApiNexSubscriptionModel =
  | "free/claude-opus-4.6"
  | "free/claude-sonnet-4.6"
  | "free/gemini-3.1-pro"
  | "free/kimi-k3"
  | "free/kimi-k2.8"
  | "free/qwen-3.8-max"
  | "free/minimax-m3"
  | "free/mimo-v2.6-flash"
  | "free/deepseek-v4-flash-0731"
  | "free/hy4";

// 5. Provider-to-Model Generic Mapping (Automatic Autocomplete in VS Code)
export type ProviderModelMap = {
  gemini: GeminiModel;
  tokenrouter: TokenRouterModel;
  apinex: ApiNexModel;
  freellm: string;
  gemini_live: string;
};

// 6. Generic Payload passed into any provider's requestCall
export interface ProviderPayload {
  messages: ChatMessageType[];
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  isJson?: boolean;
}

// 7. Config Parameters for Provider Initialization
export interface ProviderConfig<P extends ProvidersName> {
  baseUrl: string;
  routes: string[];
  apiKey: string;
  provider: P;
  models: ProviderModelMap[P][];
  defaultModel: ProviderModelMap[P];
  requestCall: (payload: ProviderPayload) => Promise<any>;
}

// Extra
export type AllModelsNames = GeminiModel | TokenRouterModel | ApiNexModel;
