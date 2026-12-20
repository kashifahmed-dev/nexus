import {
  ProviderConfig,
  ProviderModelMap,
  ProviderPayload,
  ProvidersName,
} from "../Types/aiproviders.types.js";

export class ProviderInit<P extends ProvidersName> {
  public baseUrl: string;
  public routes: string[];
  public apiKey: string;
  public provider: P;
  public models: ProviderModelMap[P][];
  public defaultModel: ProviderModelMap[P];
  public requestCall: (payload: ProviderPayload) => Promise<any>;

  constructor(config: ProviderConfig<P>) {
    this.baseUrl = config.baseUrl;
    this.routes =
      config.routes.length > 0 ? config.routes : ["v1/chat/completions"];
    this.apiKey = config.apiKey;
    this.provider = config.provider;
    this.models = config.models;
    this.defaultModel = config.defaultModel;
    this.requestCall = config.requestCall;
  }
}
