import { ChatMessageType } from "./chat.types.js";

// 1. Providers
export type ProvidersName =
  | "gemini"
  | "gemini_live"
  | "groq"
  | "freellm";

// 2. Gemini Models (Verified free-key REST models)
export type GeminiModel =
  | "gemini-flash-lite-latest"
  | "gemini-3.5-flash-lite"
  | "gemini-3.8-flash"
  | "gemini-3.7-flash"
  | "gemini-3.6-flash"
  | "gemini-3.5-flash"
  | "gemini-3.1-flash-lite"
  | "gemini-3.1-flash-lite-preview"
  | "gemini-3-flash-preview"
  | "gemini-flash-latest"
  | "gemini-4-hydrogen";

// 3. Gemini Live Models (WebSocket Bidi)
export type GeminiLiveModel =
  | "gemini-3.8-live"
  | "gemini-3.1-flash-live-preview";

// 4. Groq Models (Ultra-fast OpenAI-compatible inference)
export type GroqModel =
  | "qwen/qwen3.8-27b"
  | "openai/gpt-oss-120b"
  | "openai/gpt-oss-20b";

// 5. FreeLLM Models (CustomAPIHub verified working profiles & models)
export type FreeLLMAPiModels =
  | "auto"
  | "auto:fast"
  | "auto:smart"
  | "fusion"
  | "glm-5.3"
  | "qwen3.8-max"
  | "qwen3.8-27b"
  | "claude-sonnet-4-5"
  | "deepseek-v4.1-flash"
  | "gpt-5.4-mini"
  | "llama-3.3-70b";

// 6. Provider-to-Model Generic Mapping (Automatic Autocomplete in VS Code)
export type ProviderModelMap = {
  gemini: GeminiModel;
  gemini_live: GeminiLiveModel;
  groq: GroqModel;
  freellm: FreeLLMAPiModels;
};

// 7. Generic Payload passed into any provider's requestCall
export interface ProviderPayload {
  messages: ChatMessageType[];
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  isJson?: boolean;
}

// 8. Config Parameters for Provider Initialization
export interface ProviderConfig<P extends ProvidersName> {
  baseUrl: string;
  routes: string[];
  apiKey: string;
  provider: P;
  models: ProviderModelMap[P][];
  defaultModel: ProviderModelMap[P];
  requestCall: (payload: ProviderPayload) => Promise<any>;
}

// 9. Unified Model Union for Agent Configuration
export type AllModelsNames =
  | GeminiLiveModel
  | GroqModel
  | GeminiModel
  | FreeLLMAPiModels;
