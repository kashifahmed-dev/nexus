# 🚀 Nexus v3 Fullstack Architecture Roadmap

> **Status:** Active Fullstack Refactor  
> **Branch:** `full-refactor`  
> **Last Updated:** 19-11-2026  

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
