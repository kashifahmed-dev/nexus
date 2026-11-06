# 📐 Nexus Backend Style & Naming Guide

Yeh document hamare naye backend ka official coding standard hai. Saari nayi files, functions, aur types iske according likhe jayenge:

---

## 1. Quick Reference Table

| Category | Convention | Examples | Why / Benefit |
| :--- | :--- | :--- | :--- |
| **📁 Folders** | `lowercase` | `providers/`, `services/`, `guards/`, `db/` | Cross-platform compatibility |
| **📄 Files** | `kebab-case.ts` | `gemini.provider.ts`, `pairing-code.ts` | Prevents Linux/Docker case bugs |
| **🏷️ Types / Interfaces**| `PascalCase` (Singular) | `ChatMessage`, `GeminiModel`, `ToolResult` | Clean type semantics |
| **📦 Classes** | `PascalCase` | `ProviderInit`, `NexusAgent`, `RateLimiter` | Standard OOP convention |
| **⚡ Methods & Functions** | `camelCase` | `callApi()`, `executeTool()`, `verifyToken()` | Standard JS/TS convention |
| **🔑 Object Properties** | `camelCase` | `apiKey`, `baseUrl`, `provider`, `models` | No uppercase/snake_case mix |
| **🔒 Global Constants** | `UPPER_SNAKE_CASE` | `MAX_RETRIES`, `DEFAULT_TIMEOUT_MS` | Differentiates runtime constants |

---

## 2. Practical Examples

### ✅ Types & Generics:
```typescript
// Singular PascalCase
export type ProviderName = "gemini" | "tokenrouter" | "apinex" | "freellm";
export type GeminiModel = "gemini-3.7-flash" | "gemini-3.5-flash";

// Generic Provider-Model Map
export type ProviderModelMap = {
  gemini: GeminiModel;
  tokenrouter: TokenRouterModel;
  apinex: ApiNexModel;
  freellm: string;
};
```

### ✅ Classes & Methods:
```typescript
export class ProviderInit<P extends ProviderName> {
  private baseUrl: string;
  private apiKey: string;
  public provider: P;

  constructor(config: ProviderConfig<P>) {
    this.baseUrl = config.baseUrl;
    this.apiKey = config.apiKey;
    this.provider = config.provider;
  }

  // Clean camelCase method
  public async callApi(options: CallApiOptions<P>) {
    // ...
  }
}
```

