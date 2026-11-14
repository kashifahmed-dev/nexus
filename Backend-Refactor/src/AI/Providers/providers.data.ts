import axios from "axios";
import { env } from "../../../configs/env.config.js";
import {
  ApiNexModel,
  GeminiModel,
  ProviderPayload,
  TokenRouterModel,
} from "../Types/aiproviders.types.js";
import { liveGeminiCall } from "./livegemini.js";
import { ProviderInit } from "./main.provider.js";
import { buildExecutorPrompt } from "../instructions/agents/executor.agent.instructions.js";

const standardAxiosCall = (
  targetUrl: string,
  apiKey: string,
  payload: ProviderPayload,
  customHeaders?: any,
) => {
  const body = {
    model: payload.model,
    messages: [
      ...(payload.systemPrompt
        ? [{ role: "system", content: payload.systemPrompt }]
        : []),
      ...payload.messages.map((m) => {
        if (m.imageBase64) {
          const imgUrl = m.imageBase64.startsWith("data:")
            ? m.imageBase64
            : `data:image/png;base64,${m.imageBase64}`;
          return {
            role: m.role,
            content: [
              { type: "text", text: m.content },
              { type: "image_url", image_url: { url: imgUrl } },
            ],
          };
        }
        return m;
      }),
    ],
    temperature: payload.temperature ?? 0.5,
    ...(payload.isJson ? { response_format: { type: "json_object" } } : {}),
  };

  return axios.post(targetUrl, body, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...customHeaders,
    },
    timeout: 30000,
  });
};

export const PROVIDER_DEFAULTS = {
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com",
    defaultRoute: "v1beta/openai/chat/completions",
    defaultModel: "gemini-3.5-flash" as GeminiModel,
    models: [
      "gemini-3.7-flash",
      "gemini-3.6-flash",
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
      "gemini-3.1-pro",
    ] as GeminiModel[],
  },
  gemini_live: {
    baseUrl: "https://generativelanguage.googleapis.com",
    defaultRoute: "live",
    defaultModel: "gemini-3.8-live",
    models: ["gemini-3.8-live"],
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
    defaultModel: "auto:fast",
    models: ["auto:fast", "auto:smart", "auto:reason"],
  },
};

export const initProviders = () => {
  const geminiDefaults = PROVIDER_DEFAULTS.gemini;
  const gemini = new ProviderInit({
    provider: "gemini",
    apiKey: env.GEMINI_API_KEY,
    baseUrl: geminiDefaults.baseUrl,
    models: geminiDefaults.models,
    routes: [geminiDefaults.defaultRoute],
    defaultModel: geminiDefaults.defaultModel,
    requestCall: (payload: ProviderPayload) =>
      standardAxiosCall(
        `${geminiDefaults.baseUrl}/${geminiDefaults.defaultRoute}`,
        env.GEMINI_API_KEY,
        payload,
      ),
  });

  const geminiLiveDefaults = PROVIDER_DEFAULTS.gemini_live;
  const gemini_live = new ProviderInit({
    provider: "gemini_live",
    apiKey: env.GEMINI_API_KEY,
    baseUrl: geminiLiveDefaults.baseUrl,
    models: geminiLiveDefaults.models,
    routes: [geminiLiveDefaults.defaultRoute],
    defaultModel: geminiLiveDefaults.defaultModel,
    requestCall: (payload: ProviderPayload) =>
      liveGeminiCall({
        chatMessages: payload.messages,
        systemPrompt: payload.systemPrompt || buildExecutorPrompt(),
        model: payload.model,
      }),
  });

  const apinexDefaults = PROVIDER_DEFAULTS.apinex;
  const apinex = new ProviderInit({
    provider: "apinex",
    apiKey: env.APINEX_API_KEY,
    baseUrl: apinexDefaults.baseUrl,
    models: apinexDefaults.models,
    routes: [apinexDefaults.defaultRoute],
    defaultModel: apinexDefaults.defaultModel,
    requestCall: (payload: ProviderPayload) =>
      standardAxiosCall(
        `${apinexDefaults.baseUrl}${apinexDefaults.defaultRoute}`,
        env.APINEX_API_KEY,
        payload,
      ),
  });

  const tokenrouterDefaults = PROVIDER_DEFAULTS.tokenrouter;
  const tokenrouter = new ProviderInit({
    provider: "tokenrouter",
    apiKey: env.TOKEN_ROUTER_API,
    baseUrl: tokenrouterDefaults.baseUrl,
    models: tokenrouterDefaults.models,
    routes: [tokenrouterDefaults.defaultRoute],
    defaultModel: tokenrouterDefaults.defaultModel,
    requestCall: (payload: ProviderPayload) =>
      standardAxiosCall(
        `${tokenrouterDefaults.baseUrl}${tokenrouterDefaults.defaultRoute}`,
        env.TOKEN_ROUTER_API,
        payload,
      ),
  });

  const freellmDefaults = PROVIDER_DEFAULTS.freellm;
  const freellm = new ProviderInit({
    provider: "freellm",
    apiKey: env.FREELLM_APIKEY,
    baseUrl: freellmDefaults.baseUrl,
    models: freellmDefaults.models,
    routes: [freellmDefaults.defaultRoute],
    defaultModel: freellmDefaults.defaultModel,
    requestCall: (payload: ProviderPayload) =>
      standardAxiosCall(freellmDefaults.baseUrl, env.FREELLM_APIKEY, payload),
  });

  return {
    gemini,
    gemini_live,
    apinex,
    tokenrouter,
    freellm,
  };
};

export const Providers = initProviders();
export const providers = Providers;
