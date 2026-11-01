import { env } from "../../../configs/env.config.js";
import {
  ApiNexModel,
  GeminiModel,
  TokenRouterModel,
} from "../Types/aiproviders.types.js";

export const PROVIDER_DEFAULTS = {
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com",
    defaultRoute: "/v1beta",
    defaultModel: "gemini-3.5-flash" as GeminiModel,
    models: [
      "gemini-3.7-flash",
      "gemini-3.6-flash",
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
      "gemini-3.1-pro",
      "gemini-3.8-live",
    ] as GeminiModel[],
  },
  apinex: {
    baseUrl: "https://api.apinex.com/",
    defaultRoute: "v1/chat/completions",
    defaultModel: "free/deepseek-v4.1-flash" as ApiNexModel,
    models: [
      "free/deepseek-v4.1-flash",
      "free/deepseek-v4-pro-0813",
      "free/gemini-3.8-flash",
      "free/gpt-6-luna",
      "free/glm-5.3",
      "free/minimax-m3.1-flash",
      "free/mimo-v2.6-pro",
    ] as ApiNexModel[],
  },
  tokenrouter: {
    baseUrl: "https://router.tokenrouter.io/",
    defaultRoute: "v1/chat/completions",
    defaultModel: "qwen/qwen3.8-max-free" as TokenRouterModel,
    models: [
      "qwen/qwen3.8-max-free",
      "google/gemini-2.0-flash-exp-image-preview",
      "mistralai/mistral-large-2407",
    ] as TokenRouterModel[],
  },
  freellm: {
    baseUrl: env.FREELLM_URL,
    defaultRoute: "v1/chat/completions",
    defaultModel: "auto",
    models: ["auto"],
  },
};
