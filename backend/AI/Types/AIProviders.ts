
export type AIName = "gemini" | "tokenrouter" | "apinex" | "freellm";
export type GeminiModelsTypes =
  | "gemini-3.7-flash"
  | "gemini-3.6-flash"
  | "gemini-3.5-flash"
  | "gemini-3.5-flash-lite"
  | "gemini-3.1-flash-lite"
  | "gemini-3.1-pro"
  | "gemini-3.1-pro-preview"
  | "gemini-3.1-flash-live-preview"
  | "gemini-3.8-live";
export type TokenRouterModels =
  | "qwen/qwen3.8-max-free"
  | "google/gemini-2.0-flash-exp-image-preview"
  | "google/gemini-2.0-flash-exp-video-preview-09-2024"
  | "mistralai/mistral-large-2407"
  | "openai/gpt-oss-20b-instruct-20241022"
  | "google/nano-banana-128b-1218";
export type modelsNames = GeminiModelsTypes | TokenRouterModels;
