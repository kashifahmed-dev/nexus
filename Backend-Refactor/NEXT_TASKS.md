# 📋 Nexus v3 Backend - Next Immediate Tasks

> **Branch:** `backend-refactore`  
> **Status:** Ready for Resumption Post-Exams  
> **Created:** 16-11-2026  

---

## 🎯 Target Milestone: WebSocket Gateway & Live AI Streaming

Humare Database (`chatSession.db.ts`, `executions.db.ts`) aur AI Orchestrator (`CallNexus`) already 100% verified hain. Ab WebSocket layer ko purani legacy se clean architecture me migrate karna hai.

---

### [ ] Phase 1: Dead Code Cleanup & Types Fix (~5 mins)
- [ ] **Delete Legacy Monolith:**
  - Delete `Backend-Refactor/src/services/websocket/websocket.legacy.service.ts`
  - *Goal:* 16 purane fake TypeScript errors turant khatam ho jayenge.
- [ ] **Fix Missing Types in `Types.ts`:**
  - `CommandExecutionType` ko hata kar `WorkingOnStep` import karo (`from "../../AI/stores/workingonStore.store.js"`).
  - Clean client & device message definitions.

---

### [ ] Phase 2: Refactor Client Session (`Frontend.ts`) (~15 mins)
- [ ] **Purge Legacy Mongoose Boilerplate:**
  - Remove all imports of `SessionModel`, `AskAI`, `newSession`, `backgroundSummarize`.
  - Remove manual session updates and direct MongoDB calls.
- [ ] **Clean `onMessage` Routing:**
  - `ping` ➔ `this.send({ type: "pong" })`
  - `stop_ai` ➔ Trigger AbortController signal for running `sessionId`.
  - `sync_session` ➔ Return live steps from `WorkingOnStore.getRun(sessionId)`.
  - `chat_send` ➔ Call `CallNexus({ userId, deviceId, sessionId, content, onLiveEvent })`.
- [ ] **Live Terminal Streaming:**
  - `onLiveEvent: (step) => this.send({ type: "working_on_update", sessionId, step })`

---

### [ ] Phase 3: Refactor Device Session & Auth (`LocalBackend.ts` & `Helpers.ts`) (~10 mins)
- [ ] **Prisma Migration:**
  - Purana Mongoose `UserModel` hata kar Prisma `prisma.device` aur `prisma.user` connect karo.
  - JWT token verification import path: `../auth/jwt.service.js`.
- [ ] **Preserve 15s Reconnection Buffer:**
  - `LocalBackend.ts` ka 15-second grace period buffer intact rakhein taaki transient Wi-Fi drops par active tasks abort na hon.

---

### [ ] Phase 4: Server Attach & End-to-End Verification (~5 mins)
- [ ] **Hook into Server:**
  - `Backend-Refactor/main.server.ts` me `WebSocketService.init(server)` call attach karo.
- [ ] **Compile Verification:**
  - Run: `npm run --prefix Backend-Refactor type`
  - *Success Criteria:* **0 TypeScript errors**.
- [ ] **Live Test:**
  - Web UI / Test client se message bhejo aur verify karo ki `CallNexus` live stream steps bhej raha hai aur assistant answer return kar raha hai.
