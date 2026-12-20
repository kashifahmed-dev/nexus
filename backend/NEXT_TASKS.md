# 📋 Nexus v3 - Next Immediate Tasks

> **Branch:** `full-refactor`  
> **Status:** Active Execution  
> **Last Updated:** 19-11-2026  

---

## 🎯 Target Milestone: Backend REST Mounting & Frontend Clean Structure

With all 10 Companion tools physically verified, PostgreSQL zero-trust passing 100%, and Next.js 16 initialized in `frontend-refactor/`, our immediate priority is sealing the backend REST endpoints and structuring the frontend screens cleanly.

---

### [ ] Phase 1: Mount Backend REST Routers in `src/server/app.ts` (~15 mins)

The business logic already exists in `src/DB/` and `src/services/auth/`. We just need to create clean route files and mount them:

- [ ] **1. `src/routes/auth.routes.ts`:**
  - `POST /api/auth/register` $\rightarrow$ calls `CreateUser(name, email, password)`
  - `POST /api/auth/login` $\rightarrow$ calls `LoginUser(email, password)`
  - `GET /api/auth/me` $\rightarrow$ user authentication middleware returning safe profile
- [ ] **2. `src/routes/device.routes.ts`:**
  - `GET /api/device/list` $\rightarrow$ calls `WebSocketService.GetDevices(userId)`
  - `GET /api/device/pairing-code` $\rightarrow$ generates and stores Redis 6-digit pairing code
  - `DELETE /api/device/:deviceId` $\rightarrow$ calls `WebSocketService.RevokeDeviceHandler`
- [ ] **3. `src/routes/chat.routes.ts`:**
  - `GET /api/chat/sessions` $\rightarrow$ calls `getUserChatSessions(userId)`
  - `GET /api/chat/sessions/:sessionId` $\rightarrow$ calls `getChatSession(sessionId)`
  - `DELETE /api/chat/sessions/:sessionId` $\rightarrow$ calls `deleteChatSession(sessionId, userId)`
- [ ] **4. Mount in `src/server/app.ts`:**
  - `app.use("/api/auth", authRouter);`
  - `app.use("/api/device", deviceRouter);`
  - `app.use("/api/chat", chatRouter);`

---

### [ ] Phase 2: Agent Stability & Safe-Win HITL (`ask_user`) (~10 mins)

- [ ] **Fix Default Executor Model (`src/AI/agents/executor.agent.ts`):**
  - Change default from audio voice model `gemini-3.8-live` to fast deterministic JSON model `gemini-2.5-flash` or `auto:fast`.
  - Fixes the `[JSON PARSE FAIL]` audio repetition issue.
- [ ] **Implement Safe-Win `ask_user` Tool:**
  - In-memory 45–60s countdown promise.
  - User answers $\rightarrow$ agent continues immediately (`go on`).
  - Timeout $\rightarrow$ AI summarizes what was finished and reports timeout safely.

---

### [ ] Phase 3: Clean Frontend Structuring (`frontend-refactor/`)

- [ ] **1. Theme & Utility Setup:**
  - Create `src/lib/utils.ts` with `cn()` helper (`clsx` + `tailwind-merge`).
  - Configure Nexus Orbital Purple design tokens in `src/app/globals.css` (`#080711`, `#140d24`, `#a855f7`).
- [ ] **2. Auth Screen:**
  - Build `src/app/auth/login/page.tsx` & `registration/page.tsx` with glassmorphic cards and connecting to `localhost:3100/api/auth`.
- [ ] **3. Landing Page:**
  - Build `src/app/page.tsx` matching Figma hero monitor & *"Why Talking only?"* scene.
- [ ] **4. Chat & Control Room:**
  - Build `src/app/chat/page.tsx` with live WebSocket streaming, micro-step execution cards, and the interactive HITL Question Card.
