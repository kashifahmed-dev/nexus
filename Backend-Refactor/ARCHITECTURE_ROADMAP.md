# 🚀 Nexus v3 Backend Architecture Roadmap

> **Status:** Active Refactor  
> **Branch:** `backend-refactore`  
> **Last Updated:** 01-11-2026  

---

## 🎯 1. The Core Purpose (Walking Skeleton)

Hum ek monolithic backend se modular, enterprise-grade **Autonomous Desktop Agent** par shift ho rahe hain.

$$\text{User} \longrightarrow \text{Backend / Gateway} \longrightarrow \text{AI Agent Loop} \longrightarrow \text{Tool / Terminal} \longrightarrow \text{Answer Back}$$

---

## ✅ 2. What We Have Built So Far (Progress)

1. **Git Isolation:** Created & checked out to dedicated branch `backend-refactore`.
2. **Directory Structure:** Clean separation of `AI/`, `server/`, `services/`, `DB/`, and `configs/`.
3. **Smart Environment Loader:** [configs/env.config.ts](file:///d:/Coding/PROJECTS/Next/Nexus/Backend-Refactor/configs/env.config.ts)
   - Auto-resolves `.env` across local & parent directories.
   - Automatic key rotator collection (`env.GEMINI_KEYS`).
4. **Security Firewall:** [src/AI/guards/tool.guard.ts](file:///d:/Coding/PROJECTS/Next/Nexus/Backend-Refactor/src/AI/guards/tool.guard.ts)
   - Heuristic classification: `read`, `change`, `external`, `execute`, `destructive`, `blocked`.
   - Hard blocks on dangerous commands (`format`, `diskpart`, `registry wipe`).
5. **System Instructions:** [src/AI/instructions/system.prompt.ts](file:///d:/Coding/PROJECTS/Next/Nexus/Backend-Refactor/src/AI/instructions/system.prompt.ts)
   - Slim constitutional prompt with prompt-injection defense (`<tool_result>` data protection).
6. **Universal Contracts:** [src/AI/Types.ts](file:///d:/Coding/PROJECTS/Next/Nexus/Backend-Refactor/src/AI/Types.ts)
   - Standardized `ChatMessageType`, `NormalizedToolCall`, and `AIResponse`.

---

## 🔒 3. Key Architectural Decisions (Locked)

### A. Universal Provider Adapter (Gemini + FreeLLM)
- **Primary:** Gemini Fast REST API with Native Function Calling (`tools: [{ functionDeclarations }]`). Sub-second response, zero live audio websocket timeouts.
- **Fallback:** FreeLLM / OpenAI Gateway with smart `extractJSON` backup parser so the system never breaks when switching providers.

### B. Hybrid Storage & 5-Day Auto-Purge (Anti-Bloat)
- **`chats` Collection (Permanent):** User prompt, final answer, Cloudinary image URL, and a 40–50 line execution tail preview.
- **`execution_logs` Collection (5-Day TTL):** Full raw 5,000-line terminal outputs. Auto-deleted after 5 days via MongoDB's native `expires: "5d"` index.
- **Local Windows Disk:** Stores raw logs in `~/.nexus/logs/` as permanent offline backup.

### C. Device Secret & Pairing Security
- **Physical Pairing:** 6-digit code on first setup.
- **Device Secret PIN:** Required to unlock terminal command execution.
- **Password Reset:** Email OTP flow (`device_reset.service.ts`) for forgotten secrets.

### D. Offline Auditor / Self-Heal (FinOps Friendly)
- No inline inspector on every message (saves tokens and user latency).
- Background log auditing on filtered errors and negative user feedback cues (`"not this folder"`).

---

## 📋 4. Next Immediate Steps

```text
[ ] Step 1: src/AI/Providers/gemini.provider.ts (Fast REST Flash model call)
[ ] Step 2: src/DB/chat.model.ts & execution_log.model.ts (with 5-day TTL index)
[ ] Step 3: src/AI/agent.loop.ts (Clean ReAct loop: Think -> Tool -> Observe)
[ ] Step 4: src/server/app.ts & main.ts (Walking skeleton live verification)
```

---

## 📐 5. Gold Standard Naming Conventions (Strict Guide)

Pure backend me consistency aur Linux/Docker compatibility ke liye yeh rules locked hain:

| Category | Convention | Examples | Why / Benefit |
| :--- | :--- | :--- | :--- |
| **📁 Folders** | `lowercase` | `providers/`, `services/`, `guards/`, `db/` | Cross-platform compatibility |
| **📄 Files** | `kebab-case.ts` | `gemini.provider.ts`, `pairing-code.ts` | Prevents Linux/Docker case bugs |
| **🏷️ Types / Interfaces**| `PascalCase` (Singular) | `ChatMessage`, `GeminiModel`, `ToolResult` | Clean type semantics |
| **📦 Classes** | `PascalCase` | `ProviderInit`, `NexusAgent`, `RateLimiter` | Standard OOP convention |
| **⚡ Methods & Functions** | `camelCase` | `callApi()`, `executeTool()`, `verifyToken()` | Standard JS/TS convention |
| **🔑 Object Properties** | `camelCase` | `apiKey`, `baseUrl`, `provider`, `models` | No uppercase/snake_case mix |
| **🔒 Global Constants** | `UPPER_SNAKE_CASE` | `MAX_RETRIES`, `DEFAULT_TIMEOUT_MS` | Differentiates runtime constants |


