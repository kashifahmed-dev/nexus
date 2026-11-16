# 🚀 Nexus v3 Backend Architecture Roadmap

> **Status:** Active Refactor  
> **Branch:** `backend-refactore`  
> **Last Updated:** 08-11-2026  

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
7. **5-Second Probe-and-Detach (Complete):**
   - Replaced brittle 120s blocking wait and regex with an optimistic 5-second probe.
   - Fast commands (<5s) return immediately with exit code & output.
   - Long commands auto-promote to background tasks with initial 5s health-check logs, `taskId`, and `task_goal`.
8. **3-Tier Hierarchical Task Storage Engine (Complete):**
   - **Tier 1 (Hot / Active RAM):** Live ConPTY process streams in `ActiveTasks`.
   - **Tier 2 (Warm / Recent Finished RAM FIFO):** Bounded Ring Buffer of max 20 finished tasks ($O(1)$ memory bound on laptops).
   - **Tier 3 (Cold / Disk Spillover):** 21st task automatically spills to `%APPDATA%\Nexus\task_logs\<taskId>.json`.
   - **Read-Through Fallback (`PeekTask`):** Searches Active RAM ➔ Finished RAM ➔ Disk File Archive.
   - **Dual Task Reporting (`get_running_tasks`):** Reports both active running tasks and recently finished tasks after network reconnections.

---

## 🔒 3. Key Architectural Decisions (Locked)

### A. Universal Provider Adapter (Gemini + FreeLLM)
- **Primary:** Gemini Fast REST API with Native Function Calling (`tools: [{ functionDeclarations }]`). Sub-second response, zero live audio websocket timeouts.
- **Fallback:** FreeLLM / OpenAI Gateway with smart `extractJSON` backup parser so the system never breaks when switching providers.

### B. Hybrid Storage & 5-Day Auto-Purge (Anti-Bloat)
- **`chats` Collection (Permanent):** User prompt, final answer, Cloudinary image URL, and a 40–50 line execution tail preview.
- **`execution_logs` Collection (5-Day TTL):** Full raw 5,000-line terminal outputs. Auto-deleted after 5 days via MongoDB's native `expires: "5d"` index.
- **Local Windows Disk:** Stores raw logs in `~/.nexus/logs/` as permanent offline backup.

### C. Zero-Trust Device Secret & Pairing Security (Next Boss Fight)
- **Physical Pairing:** 6-digit one-time code on initial setup.
- **Mandatory Device Secret (PIN / Passphrase):**
  - Set by user during initial device registration.
  - Stored in MongoDB using **One-Way Salted Hashing** (`bcrypt` / `argon2` with random salt).
  - Raw secret is never stored, never logged, and irreversible even in a database compromise.
- **The "Sudo" Redis 5-Minute Grace Period:**
  - Frontend prompts for Device Secret modal on device selection or before executing first system command.
  - On verification, backend stores an authorization token in Redis: `device_auth:<userId>:<deviceId>` with a **5-minute TTL (300s)**.
  - All subsequent agent commands run seamlessly through Redis (<1ms overhead) without prompting user or hitting MongoDB.
  - Session auto-locks after 5 minutes of inactivity.
- **Local Token Vault via Windows DPAPI:**
  - Replaces plaintext `%APPDATA%\Nexus\deviceToken.json` with hardware-tied Windows DPAPI (`ProtectedData.Protect` scoped to `CurrentUser`).
  - Tied to Windows login password and TPM chip; prevents local malware or other users from stealing the token.
- **Password Reset:** Email OTP flow (`device_reset.service.ts`) for forgotten secrets.

### D. Offline Auditor / Self-Heal (FinOps Friendly)
- No inline inspector on every message (saves tokens and user latency).
- Background log auditing on filtered errors and negative user feedback cues (`"not this folder"`).

---

## 📋 4. Architectural Milestones

- [x] **Milestone 1: Database Persistence Layer (`src/DB/`)**
  - PostgreSQL Prisma models (`chatSession.db.ts`).
  - AES-256-GCM encrypted screenshot storage & zero RAM leak pipeline (`executions.db.ts`).
- [x] **Milestone 2: Autonomous Agent Core Loop (`src/AI/`)**
  - `CallNexus` multimodal orchestrator with automatic session creation, prompt defense, and execution history.
  - `WorkingOnStore` in-memory live stream engine.
- [x] **Milestone 3: Zero-Trust Auth & Server Hardening (`src/server/`, `src/services/auth/`)**
  - Email OTP verification, JWT auth token issuance, bcrypt secret hashing.
- [ ] **Milestone 4: Unified WebSocket Gateway & Live Streaming (`src/services/websocket/`)**
  - Real-time client session multiplexing (`chat_send`, `stop_ai`, `sync_session`).
  - 15-second graceful reconnection buffer for Windows Companion devices.
  - *Detailed actionable checklist located in:* [NEXT_TASKS.md](file:///d:/Coding/PROJECTS/Next/Nexus/Backend-Refactor/NEXT_TASKS.md)
- [ ] **Milestone 5: Multi-Device Orchestration & Production Polish**
  - Dual-channel consent (Web + Desktop toast notification).
  - Background ephemeral memory / sidecar Q&A drawer.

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

---

## 🔔 6. Future Desktop Features (Backlog)

### A. Windows Native Interactive Toast Notifications & HITL Consent
- **Idea Logged:** 16-11-2026
- **Architecture Document:** [companion_toast_notifications.md](file:///C:/Users/Kashif/.gemini/antigravity/brain/ba4669a9-755a-4e12-a64c-4a5818f62ac5/companion_toast_notifications.md)
- **Features:**
  1. **Screenshot & High-Risk Tool Consent:** C# Companion dispatches interactive Windows Toast with `[ Allow ]` / `[ Deny ]` buttons directly in Action Center.
  2. **Native Dropdown Selections:** Uses Windows `<input type="selection">` for multi-option consent (`Allow Once`, `Allow for 15 mins`, `Block`).
  3. **Recent Tool Usage Digest:** Summary notification of recent agent operations.

### B. Device Function Permission Gates (Finishing Polish Checklist)
- [ ] **Dual-Channel Consent (Local + Remote Web):** Prompt user permission before sensitive device actions (`allow screenshot?`, `allow tool execution?`, `allow file write?`).
  - **Allowed Tools List on Frontend:** User settings panel displaying pre-allowed / togglable tools (`capture_screen`, `terminal`, `launch_app`).
  - **Conditional Web Notification:** Permission prompt pushed to Frontend over WebSocket **only if** an active web session is connected; otherwise falls back to local Desktop Toast.
  - **10s Fail-Closed Timeout (Auto-Reject):** Agar 10s tak user response nahi karta, toh execution automatically reject/deny ho jayegi taaki agent loop freeze na ho!
  - **Local Desktop:** Native Windows Toast with Allow/Deny when user is at the PC.
  - Review and implement during final finishing phase.

### C. Desktop Visual Snip, AR Whiteboard & Crop Annotation Tool ("Project HUD")
- **Idea Logged:** 16-11-2026
- **Core Concept:** Zero-friction desktop visual feedback loop. User never needs to open the web UI or write long essays explaining bugs. Bas screen pe circle banao ya crop karo, aur Nexus turant action lega!
- **Features & Architecture:**
  1. **Instant Trigger (No Web UI Needed):**
     - Global Hotkey (`Alt + Space` / `Ctrl + Shift + S`) ya Windows System Tray / Floating Dock (Microsoft PC Manager style) se 1-click launch.
  2. **Interactive Snip & Whiteboard Overlay (C# WPF / WinUI):**
     - **Freehand Markup:** Circles, arrows, callout text directly on the live screen.
     - **Region Crop (Snip Tool):** Poori 4K screen bhejke tokens waste karne ke bajaye user sirf specific error dialog ya code snippet ko crop kar sakta hai.
     - **Quick Voice / Text Input:** Floating minimal input field (`[ 🎙️ / 💬 "Fix this error" ]`).
  3. **Direct Companion-to-Backend Tunnel:**
     - C# Companion automatically flattens annotations onto the cropped/full image.
     - Shoots payload directly to Nexus WebSocket (`type: "visual_query"`, `{ imageBase64, prompt, cropBounds }`).
  4. **Multimodal Agent Focused Attention:**
     - Gemini 2.5 Flash visual markup (red circles, highlighted boxes, cropped regions) ko detect karke 100% focused attention deta hai — zero hallucination, pinpoint accuracy.
  5. **Reverse AR Guidance (Nexus-to-User HUD):**
     - Jab Nexus user ko kuch sikhana ya navigate karwana chahta hai, Nexus user ki screen par transparent click-through (`WS_EX_TRANSPARENT`) glowing purple arrow ya box bana sakta hai: `[ Click Here ]`.
     - 5 seconds me auto-fade ya tray icon se 1-click clear.

### D. Rich Task Goals & Lifecycle Metadata Engine ("Mission Control")
- **Idea Logged:** 16-11-2026
- **Core Concept:** Raw PIDs aur CLI commands ko intent-driven autonomous "Missions" me upgrade karna. Har background task ke paas uska natural language goal, target port, state machine, aur execution context hoga.
- **Features & Architecture:**
  1. **Intent-Driven Metadata Contract:**
     - `goal`: Human & AI readable goal (e.g., `"Starting Next.js Frontend Dev Server on port 3000"`).
     - `triggeredByPrompt`: User ki original request (`"run frontend and check build"`).
     - `sessionId`: Kis conversation ne start kiya.
     - `cwd`: Working directory (`"d:/Coding/.../frontend"`).
     - `expectedPort` / `healthCheckUrl`: e.g. `3000` / `http://localhost:3000`.
  2. **Live Lifecycle State Machine:**
     - `starting` ➔ `healthy` / `running` ➔ `unhealthy` / `crashed` / `completed` / `killed`.
     - `recentLogTail`: Last 5-10 lines of terminal output instantly accessible without disk I/O.
  3. **Autonomous Agent Cross-Turn Awareness:**
     - User 10 minutes baad poochta hai: *"Dev server ready ho gaya kya?"*
     - AI raw `Get-Process` ya guessing ke bajaye seedha `goal == "Starting Next.js Frontend Dev Server"` check karega, log verify karega, aur instantly confirm karega!
  4. **Frontend "Mission Control" Drawer:**
     - Sleek UI panel jaha raw `node.exe` ke badle human-friendly task cards dikhenge with live status badges, live ports, and 1-click kill/peek buttons.






