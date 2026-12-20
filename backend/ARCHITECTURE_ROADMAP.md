# 🚀 Nexus v3 Fullstack Architecture Roadmap

> **Status:** Active Fullstack Refactor  
> **Branch:** `full-refactor`  
> **Last Updated:** 16-12-2026  

---

## 🎯 1. The Core Purpose (Walking Skeleton)

Nexus is an enterprise-grade **Autonomous Desktop Agent** connecting cloud AI models with local Windows operating system automation via a low-latency 3-tier architecture:

$$\text{User / Web UI (Next.js 16)} \longleftrightarrow \text{Cloud Backend (Node/WS)} \longleftrightarrow \text{Windows Companion (C# .NET 9 Daemon)} \longleftrightarrow \text{OS / ConPTY / UIA}$$

---

## ✅ 2. What We Have Built & Verified So Far

1. **Monorepo Branch Unification:** 
   - Renamed active branch to `full-refactor` covering Backend, Frontend, and Companion.
2. **PostgreSQL & Prisma Zero-Trust Suite (100% Pass):**
   - Verified via `Tests/main.test.ts` across all 6 scenarios:
     - Scenario 1: User Account, Bcrypt 12-rounds, Single-Use OTP, Replay Attack Guards.
     - Scenario 2: Redis Pairing Codes (300s TTL, auto-invalidation, case-insensitive).
     - Scenario 3: Device Linking with SHA-256 + Pepper hashes (DB-dump proof).
     - Scenario 4: Sudo Device PIN, 4-attempt Brute-Force 5-min Lockout, Sliding Session Refresh.
     - Scenario 5: IDOR Guards & Forgot PIN Reset flow.
     - Scenario 6: Remote Revocation (instantly disconnects companion and purges Redis).
3. **Wired & Verified 10 AI Tools to Physical Windows Companion:**
   - Real end-to-end execution verified with physical Windows machine:
     - `terminal`: Real ConPTY shell commands.
     - `system_info`: Live CPU load, clock, voltage, and RAM telemetry.
     - `search_app` & `search`: Executable finding and file indexing.
     - `display_content`: Live Windows screen capture fed to Gemini Vision.
     - `task_list`, `task_log`, `task_kill`, `task_input`: Background ConPTY interactive tasks.
4. **Companion Architecture Preservation:**
   - `Local-BE-v2/Desktop/companion`: Dedicated for Desktop app (paired with Electron via Named Pipe `\\.\pipe\NexusAgentPipe`).
   - `Local-BE-v2/CLI/companion`: Dedicated for low-end PC lightweight headless CLI daemon (`nexus.exe`, ~15MB RAM).
5. **Frontend Scaffolding (`frontend-refactor/`):**
   - Initialized with **Next.js 16.4.6**, **React 19.3.0**, **Tailwind CSS v4.3.3**, and **TypeScript**.
   - Installed essentials: `zustand`, `lucide-react`, `@tabler/icons-react`, `clsx`, `tailwind-merge`.
   - Verified with production build (`next build` compiled in 2.9s with 0 errors).

---

## 🤝 3. Human-in-the-Loop (HITL) Architecture (`ask_user`)

When an agent requires confirmation (e.g. deleting files, sensitive commands, clarification), execution flows through the HITL state machine:

```
                  ┌──────────────────────┐
                  │    AI calls tool:    │
                  │      ask_user        │
                  └──────────┬───────────┘
                             │
            ┌────────────────┴────────────────┐
            ▼                                 ▼
   [Path 1: Safe-Win (Phase 1)]      [Path 2: Full State Machine (Phase 2)]
   - In-memory 45-60s wait           - Wait in-memory threshold (30s)
   - Emits WS event to UI            - If no answer, spill to Redis (TTL: 10m)
   - Response -> Go on immediately   - User response rehydrates session & workingstore
   - Timeout  -> AI final answer     - TTL expiry -> DB timeout record
```

### Path 1: The Safe-Win Version (Immediate Implementation)
- **Goal:** Fastest path to live interactive UI cards without Redis cache race conditions.
- **Workflow:**
  1. AI executes `ask_user({ question, options })`.
  2. Emits WebSocket event `{ type: "ask_user", questionId, question, options }` to frontend.
  3. Awaits an in-memory Promise with a 45–60s countdown timer.
  4. **User responds in time:** Promise resolves $\longrightarrow$ **Go on (`resume` agent loop immediately).**
  5. **User does not respond in time (Timeout):** Promise times out $\longrightarrow$ Tool returns:  
     *`"[TIMEOUT]: User did not respond within the time limit. Conclude task safely and report current progress."`*  
     $\longrightarrow$ AI outputs its final answer, and ends gracefully without hanging.

### Path 2: Full Scaled Version (User's Excalidraw HITL State Machine)
- **Goal:** Long-term offline suspension (user walks away for coffee, closes laptop, returns hours later).
- **Workflow:**
  1. `Ask User` called $\longrightarrow$ checks fast in-memory threshold (30s).
  2. If user steps away: In-memory loop pauses and writes `{ history, workingStoreData, questionId }` to **Redis with a 10-minute TTL**.
  3. Active Node.js memory handle is freed.
  4. **If User Responds within 10m:**
     - WebSocket receives `{ type: "hitl_answer", questionId, answer }`.
     - State rehydrated from Redis $\longrightarrow$ `workingstore data` combined $\longrightarrow$ Agent restarted with existing history + answer.
  5. **If No Response (10m TTL Expires):**
     - Eviction detected $\longrightarrow$ Question and timeout state combined and persisted permanently into PostgreSQL (`DB`).
     - Session closed as `TIMED_OUT`.

---

## 🏛️ 4. Future Scaling Pattern: AgentManager & AgentSession (Actor Runtime)

To transition from ad-hoc `CallNexus()` functions to an independent agent runtime, the architecture will scale into an **Actor / Session Manager**:

- **`AgentSession`**: Stateful controller for a single conversation/task (`.start()`, `.pause()`, `.resume()`, `.stop()`, `.getStatus()`).
- **`AgentManager`**: Global in-memory registry of live sessions (`AgentManager.get(sessionId)`).
- **Benefits:**
  - Allows UI stop/pause buttons to target sessions instantly via `AgentManager.get(sessionId)?.stop()`.
  - Enables Worker Thread or Child Process sandboxing if heavy autonomous agents need isolated CPU/RAM limits.

---

## 📋 5. Immediate Milestone Roadmap

- [x] **Milestone 1:** Physical Windows Companion live execution verified (10/10 tools passing).
- [x] **Milestone 2:** Zero-Trust PostgreSQL database and encryption pipeline verified.
- [x] **Milestone 3:** Next.js 16 frontend scaffolded and dependencies installed.
- [ ] **Milestone 4: Backend REST Gateway & Model Stabilization:**
  - Mount `/api/auth` (`login`, `register`, `me`).
  - Mount `/api/device` (`list`, `pairing-code`, `revoke`).
  - Mount `/api/chat` (`sessions`, `:sessionId`).
  - Switch default executor model from audio (`gemini-3.8-live`) to fast JSON text model (`gemini-2.5-flash`).
  - Implement the Safe-Win `ask_user` tool handler.
- [ ] **Milestone 5: Frontend Clean Structure & Orbital Purple UI:**
  - Configure design tokens in `globals.css` (`brand-base: #080711`, `brand: #a855f7`).
  - Implement `/auth/login` and `/auth/registration`.
  - Implement Landing Page (`/`) and Chat UI (`/chat`) matching Figma.

---

## 🔒 6. Local-First Artifact, Image & Log Streaming Architecture

Nexus implements a **local-first, pointer-backed storage and on-demand streaming architecture** for desktop screenshots, large terminal outputs, and vision execution — eliminating cloud DB bloat while preserving full privacy and agent inspectability.

### 1. Core Architectural Tenets
1. **Local-First Storage + Pointer-Only Cloud DB ($0 Baseline Cost):**
   - Both **desktop screenshots** and **full terminal command logs** live natively on the user's Windows Companion PC (inside sandboxed local directories such as `artifacts/` and `task_logs/`).
   - PostgreSQL (`Execution` table) stores **lightweight pointers and semantic metadata only** (`artifactId`, `deviceId`, `kind: "image" | "log"`, `summary`, `size` / `lineCount`, `format`, `createdAt`) — keeping cloud DB load minimal. If the user clears/loses their PC data, local artifact data goes with it rather than bloating cloud storage.
   - **Security Rule:** Cloud DB and frontend pass **opaque `artifactId` + `deviceId` pointers**, never raw filesystem paths (`C:\...`), so the Companion only resolves files inside its own dedicated artifact directory.
2. **Optional Cloud Save Mode (Offline / Anywhere Fallback):**
   - **Default Mode:** Zero third-party cloud uploads. If the target PC is offline when viewing past chats, the UI displays stored text summaries with `[PC is Offline — Turn on Optional Cloud Save to view media from anywhere]`.
   - **Opt-In Cloud Save:** Users who need remote access while their PC is shut down can explicitly enable optional cloud sync for selected/captured artifacts.
3. **Selective Batch Loading & Packetized WebSocket Streaming:**
   - **Shoulder-Surfing & Bandwidth Control:** Screenshots in chat render as masked AI summaries with **"View Image"**, **"Reveal All"**, and **multi-select checkboxes + a "Load" button** (e.g., picking specific captures out of 20 images).
   - When the PC is online and the user clicks **Load**, the Companion streams only the requested artifacts in **packetized chunks** (interleaved cleanly so WebSocket heartbeats/`ping` watchdogs never starve).
4. **Virtualized / On-Screen Scroll Loading for Terminal Logs:**
   - Large terminal outputs never dump into the browser DOM or over the network all at once.
   - The UI combines **Windowed / Virtualized Rendering** (rendering only visible lines) with **Lazy Range Streaming** (`offset`, `limit` / byte-range chunks fetched from the Companion PC as the user scrolls).
5. **Agent Log Re-Inspection (Zero Re-Execution):**
   - Because full execution logs stay persisted locally on the PC by `artifactId`, the AI agent can query larger slices or inspect deeper error lines from past commands without re-running expensive or side-effect-heavy shell commands.
6. **Two-Tier Agent Vision Separation:**
   - **Tier 1 (Nexus Reasoning / Context Distillation):** Captured image base64 $\rightarrow$ dedicated `Image Agent` produces a concise semantic summary $\rightarrow$ passed to `Nexus AI` working agent (preserves context window; saves vision tokens). Pointer + summary saved to DB.
   - **Tier 2 (MCP / Coordinate Automation):** Ephemeral in-memory base64 pass-through to tools/MCP strictly for UI coordinates/clicks. **No save to DB**.

### 2. High-Level Artifact Capture & Pointer Flow
```
[User / Agent] ──> [Backend] ──> [Companion PC] ──> [Local Disk (artifacts/ & task_logs/)]
                        │                                    ▲
      ┌─────────────────┴─────────────────┐                  │ (On-demand log range read;
      ▼                                   ▼                  │  no command re-run!)
[Tier 1: Image/Log Summary]      [Tier 2: MCP / Tool]        │
  - Concise summary to Nexus AI    - Ephemeral in-memory     │
  - Save lightweight pointer       - NO DB save              │
    {artifactId, deviceId, summary}                          │
    (Optional: Cloud Save if enabled)                        │
```

### 3. On-Demand UI & Scroll Retrieval Sequence
```
[Images: Select + Load] ──┐
                          ├──> [Chat UI] ──> [Backend] ──> [Companion PC (if online)]
[Logs: Scroll Window] ────┘         │                             │
                                    │ (if offline)                ▼
                          "PC Offline: Enable Cloud Save"   [Read artifactId / range]
                                                                  │
[UI Renders Packets / Visible Log Slice] <── [Chunked WS Packets] ┘
```

---

## 💡 7. Future Ideas Backlog (Parked for Later Design)

### Idea: "Key has been store to the backend so that to unlock on the local backend"
- **Status:** Parked Raw Concept *(Full design deferred until after Dec 2026 exams & v1 launch)*
- **Core Note:** Cloud Backend stores an unlock key / key-share used to authorize and unlock protected local state or encrypted operations on the Local Windows Companion (`Local-BE-v2`) remotely.

---

## 🚀 8. v1 First-Launch Plan vs v1.1 Backlog *(Added 16-12-2026)*

### ✅ Newly Completed (Since Section 5)
- **REST & UI Control Plane:** Mounted `/api/auth`, `/api/devices`, `/api/chat` and built Orbital Purple UI (`Sidebar`, `DeviceSetup`, `DeviceSettings`, `DeviceUnlockPopUp`, `/images` gallery with 10-item Load More pagination).
- **Per-Device Tool Permissions (`disabledTools`):** Enforced across Postgres (`Device.disabledTools`), Agent prompt/guard (`getEnabledTools` / `getActiveTools`), `WebSocketService.sendCmdRequest`, and C# `CommandCenter` (`IsToolDisabled`), with Save/Cancel controls in `DeviceSettings`.
- **Canonical Tool Action Names:** Standardized `terminal`, `capture_screen`, `launch_app`, `search`, `search_app`, `system_info`, and `task_*` (`task_list`, `task_peek`, `task_input`, `task_kill` grouped under `"tasks"`).
- **Local-First Screenshot Pointers:** `Image` table + `Execution.imageId` & `imageSummary` + companion `get_images` (removed Cloudinary / DB base64 bloat).

### 🎯 v1 First-Launch Scope (Lean Launch)
> **Product Focus:** External **MCP Clients** (Claude Desktop, Cursor, VS Code) are the primary v1 user workflow; the Web Dashboard acts as the device/security/images control plane, with Nexus Chat rate-limited to protect API quota.

1. **MCP Server + Thin Tool Adapters:**
   - Expose the 7 tool groups via thin MCP adapters calling `WebSocketService.sendCmdRequest` directly (automatically inheriting Sudo Lock, `isService`, and `disabledTools`).
   - Keep MCP adapters separate from `AI/Tools/*` so MCP calls return MCP-native payloads (e.g., `capture_screen` image/summary) without triggering `WorkingOnStore` or chat DB side effects.
   - Provide user MCP token/config generation (`mcp.json`) in the dashboard.
2. **AI Quota & Token Rate Limiting:**
   - Enforce Redis per-user request and token caps on Nexus Chat endpoints to prevent API credit abuse.
3. **`terminal` `goal` Argument:**
   - Add an optional `goal` field to `terminal` (without adding `isDaemon`) so 5s auto-promoted tasks populate `TaskMetadata.Goal` instead of `"No Goal Defined"`.

### ⏭️ Parked for v1.1 (Post-Launch)
- **Smart Background Task Wake-Up (`waitForTaskId` + Middle Message):** Keep the 5s auto-promotion threshold; let the Agent decide after inspecting `outputPreview` whether a promoted process is indefinite (`npm run dev` → reply immediately) or finite (`winget install` → save temporary middle message, delete on `task_finished` / disconnect / TTL, and trigger final Agent turn).
- **Interactive Timed Approvals (`requiresApproval`):** Extend `tool.guard.ts` + Section 3 HITL with **Allow Once / Allow for X min (Redis TTL) / Deny**.
- **Hardware Binding:** Send Windows `MachineGuid` as `hardwareId` from Companion during `PairingInit` / `auth` (currently defaults to `"PC"`).

