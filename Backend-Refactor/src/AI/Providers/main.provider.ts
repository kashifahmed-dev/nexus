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
  public async request(body: any, route: string = "", customHeaders?: any) {
    // Agar route diya ho toh jod lo, warna direct baseUrl call karo:
    const targetUrl = route ? `${this.baseUrl}${route}` : this.baseUrl;

    return axios.post(targetUrl, body, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        ...customHeaders,
      },
      timeout: 30000,
    });
  }
}
