import axios from "axios";
import { env } from "../../../configs/env.config.js";
import {
  FreeLLMAPiModels,
  GeminiLiveModel,
  GeminiModel,
  GroqModel,
  ProviderPayload,
} from "../Types/aiproviders.types.js";
import { liveGeminiCall } from "./livegemini.js";
import { ProviderInit } from "./main.provider.js";
import { buildExecutorPrompt } from "../instructions/agents/executor.agent.instructions.js";

const buildEndpoint = (baseUrl: string, route: string): string => {
  const trimmed = baseUrl.replace(/\/+$/, "");
  if (trimmed.endsWith("/chat/completions")) return trimmed;
  return `${trimmed}/${route.replace(/^\/+/, "")}`;
};

export const standardAxiosCall = (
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
    defaultModel: "gemini-flash-lite-latest" as GeminiModel,
    models: [
      "gemini-flash-lite-latest",
      "gemini-3.5-flash-lite",
      "gemini-3.8-flash",
      "gemini-3.7-flash",
      "gemini-3.6-flash",
      "gemini-3.5-flash",
      "gemini-3.1-flash-lite",
      "gemini-3.1-flash-lite-preview",
      "gemini-3-flash-preview",
      "gemini-flash-latest",
      "gemini-4-hydrogen",
    ] as GeminiModel[],
  },
  gemini_live: {
    baseUrl: "https://generativelanguage.googleapis.com",
    defaultRoute: "live",
    defaultModel: "gemini-3.8-live" as GeminiLiveModel,
    models: [
      "gemini-3.8-live",
      "gemini-3.1-flash-live-preview",
    ] as GeminiLiveModel[],
  },
  groq: {
    baseUrl: "https://api.groq.com/openai/v1",
    defaultRoute: "chat/completions",
    defaultModel: "qwen/qwen3.8-27b" as GroqModel,
    models: [
      "qwen/qwen3.8-27b",
      "openai/gpt-oss-120b",
      "openai/gpt-oss-20b",
    ] as GroqModel[],
  },
  freellm: {
    baseUrl:
      env.FREELLM_URL ||
      "https://customapihub.onrender.com/v1/chat/completions",
    defaultRoute: "v1/chat/completions",
    defaultModel: "auto:fast" as FreeLLMAPiModels,
    models: [
      "auto",
      "auto:fast",
      "auto:smart",
      "fusion",
      "glm-5.3",
      "qwen3.8-max",
      "qwen3.8-27b",
      "claude-sonnet-4-5",
      "deepseek-v4.1-flash",
      "gpt-5.4-mini",
      "llama-3.3-70b",
    ] as FreeLLMAPiModels[],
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
        buildEndpoint(geminiDefaults.baseUrl, geminiDefaults.defaultRoute),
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

  const groqDefaults = PROVIDER_DEFAULTS.groq;
  const groq = new ProviderInit({
    provider: "groq",
    apiKey: env.GROQ_API_KEY,
    baseUrl: groqDefaults.baseUrl,
    models: groqDefaults.models,
    routes: [groqDefaults.defaultRoute],
    defaultModel: groqDefaults.defaultModel,
    requestCall: (payload: ProviderPayload) =>
      standardAxiosCall(
        buildEndpoint(groqDefaults.baseUrl, groqDefaults.defaultRoute),
        env.GROQ_API_KEY,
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
      standardAxiosCall(
        buildEndpoint(freellmDefaults.baseUrl, freellmDefaults.defaultRoute),
        env.FREELLM_APIKEY,
        payload,
      ),
  });

  return {
    gemini_live,
    groq,
    gemini,
    freellm,
  };
};

export const Providers = initProviders();
export const providers = Providers;
