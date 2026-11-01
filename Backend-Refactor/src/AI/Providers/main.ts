import axios from "axios";
import {
  ApiNexModel,
  GeminiModel,
  ProviderConfig,
  ProviderModelMap,
  ProvidersName,
  TokenRouterModel,
} from "../Types/aiproviders.types.js";
import { ChatMessageType } from "../Types/chat.types.js";
import { env } from "../../../configs/env.config.js";
import { PROVIDER_DEFAULTS } from "./providers.data.js";

export interface CallApiOptions<P extends ProvidersName> {
  chatMessages: ChatMessageType[];
  model?: ProviderModelMap[P];
  systemPrompt: string;
  isJson?: boolean;
  routeIndex?: number;
  retryCount?: number;
}

export class ProviderInit<P extends ProvidersName> {
  private baseUrl: string;
  private routes: string[] = ["v1/chat/completion"];
  private apiKey: string;
  public provider: P;
  public models: ProviderModelMap[P][];
  public defaultModel: ProviderModelMap[P];
  constructor(config: ProviderConfig<P>) {
    this.baseUrl = config.baseUrl;
    this.routes = config.routes.length > 0 ? config.routes : this.routes;
    this.apiKey = config.apiKey;
    this.provider = config.provider;
    this.models = config.models;
    this.defaultModel = config.defaultModel;
  }

  // Http Call to Provider
  public async callApi({
    chatMessages,
    model = this.defaultModel,
    systemPrompt,
    isJson = true,
    routeIndex = 0,
    retryCount = 0,
  }: CallApiOptions<P>) {
    const formattedMessages = [
      {
        role: "system",
        content: systemPrompt,
      },
      ...chatMessages,
    ];

    try {
      const targetUrl = `${this.baseUrl}${this.routes[routeIndex] || this.routes[0]}`;

      const response = await axios.post(
        targetUrl,
        {
          model: model,
          messages: formattedMessages,
          temperature: 0.5,
          ...(isJson && {
            response_format: {
              type: "json_object",
            },
          }),
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
          },
          timeout: 30000,
        },
      );

      return {
        success: true,
        data: response.data,
      };
    } catch (err: any) {
      console.warn(
        `[PROVIDER ERROR] ${this.provider} failed:`,
        err?.response?.data || err?.message || err,
      );
      return {
        success: false,
        error: err?.message || "PROVIDER_REQUEST_FAILED",
        status: err?.response?.status,
        data: err?.response?.data,
      };
    }
  }
}

export const initProviders = () => {
  const geminiDefaults = PROVIDER_DEFAULTS.gemini;
  const gemini = new ProviderInit({
    provider: "gemini",
    apiKey: env.GEMINI_API_KEY,
    baseUrl: geminiDefaults.baseUrl,
    models: geminiDefaults.models,
    routes: [geminiDefaults.defaultRoute],
    defaultModel: geminiDefaults.defaultModel,
  });

  const apinexDefaults = PROVIDER_DEFAULTS.apinex;
  const apinex = new ProviderInit({
    provider: "apinex",
    apiKey: env.APINEX_API_KEY,
    baseUrl: apinexDefaults.baseUrl,
    models: apinexDefaults.models,
    routes: [apinexDefaults.defaultRoute],
    defaultModel: apinexDefaults.defaultModel,
  });

  const tokenrouterDefaults = PROVIDER_DEFAULTS.tokenrouter;
  const tokenrouter = new ProviderInit({
    provider: "tokenrouter",
    apiKey: env.TOKEN_ROUTER_API,
    baseUrl: tokenrouterDefaults.baseUrl,
    models: tokenrouterDefaults.models,
    routes: [tokenrouterDefaults.defaultRoute],
    defaultModel: tokenrouterDefaults.defaultModel,
  });

  const freellmDefaults = PROVIDER_DEFAULTS.freellm;
  const freellm = new ProviderInit({
    provider: "freellm",
    apiKey: env.FREELLM_APIKEY,
    baseUrl: freellmDefaults.baseUrl,
    models: freellmDefaults.models,
    routes: [freellmDefaults.defaultRoute],
    defaultModel: freellmDefaults.defaultModel,
  });

  return {
    gemini,
    apinex,
    tokenrouter,
    freellm,
  };
};
export const providers = initProviders();
