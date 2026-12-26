import { create } from "zustand";
import {
  ChatMessage,
  ChatSession,
  ChatState,
  DbChatSessionResponse,
  WorkingOnStepStatus,
} from "./types/chatStore.types";
import { apiRequest } from "@/lib/api";

const NEW_SESSION_KEY = "__new__";

export const useChatStore = create<ChatState>((set, get) => ({
  activeSessionId: null,
  messagesBySession: {},
  workingBySession: {},
  pendingMessage: null,
  sessions: [],
  loadChatSession: async () => {
    const currentActiveSessionId = get().activeSessionId;
    if (!currentActiveSessionId) return;
    const res = await apiRequest<DbChatSessionResponse>(
      `/chat/${currentActiveSessionId}`,
      { method: "GET" },
    );
    if (!res.success || !res.data?.messages) return;
    const mapped: ChatMessage[] = res.data.messages.map((m) =>
      m.role === "user"
        ? {
            id: m.id,
            role: "user",
            content: m.content,
            sessionId: currentActiveSessionId,
            status: "success",
          }
        : {
            id: m.id,
            role: "assistant",
            content: m.content,
            sessionId: currentActiveSessionId,
            stage: m.isAborted ? "aborted" : "completed",
            workSeconds: m.workSeconds ?? 0,
            executions: (m.executions ?? []).map((e) => {
              const status: WorkingOnStepStatus =
                e.status === "completed"
                  ? "success"
                  : e.status === "failed"
                    ? "error"
                    : "running";
              return {
                stepId: e.id,
                toolName: e.toolName,
                status,
                label: e.summary,
                durationMs: e.durationMs ?? undefined,
                display: e.display ?? undefined,
              };
            }),
          },
    );
    get().setMessages(currentActiveSessionId, mapped);
    return;
  },
  fetchChatSessions: async () => {
    try {
      const res = await apiRequest<ChatSession[]>("/chat/sessions", {
        method: "GET",
      });
      if (!res.success || !res.data) return;

      const sessions = res.data.map((s) => ({
        id: s.id,
        title: s.title,
      }));

      set({ sessions });
      return;
    } catch (error) {
      console.error("Failed to fetch chat sessions:", error);
      return;
    }
  },
  upsertLiveStep: (sessionId, step) =>
    set((state) => {
      const list = state.messagesBySession[sessionId] ?? [];
      const last = list[list.length - 1];

      // Update the Last AI Bubble Message
      if (last && last.role === "assistant" && last.stage === "executing") {
        const steps = [...(last.executions ?? [])];
        const idx = steps.findIndex((s) => s.stepId === step.stepId);
        if (idx >= 0) steps[idx] = step;
        else steps.push(step);

        const updatedLast = { ...last, executions: steps };
        return {
          messagesBySession: {
            ...state.messagesBySession,
            [sessionId]: [...list.slice(0, -1), updatedLast],
          },
        };
      }

      // Create new AI Message Bubble if not present
      return {
        messagesBySession: {
          ...state.messagesBySession,
          [sessionId]: [
            ...list,
            {
              id: `a-${Date.now()}`,
              role: "assistant",
              content: "",
              sessionId,
              stage: "executing",
              workSeconds: 0,
              executions: [step],
            },
          ],
        },
      };
    }),

  finalizeAIMessage: (sessionId, { reply, workSeconds, stage, executions }) =>
    set((state) => {
      const list = state.messagesBySession[sessionId] ?? [];
      const last = list[list.length - 1];

      if (last && last.role === "assistant" && last.stage === "executing") {
        const finalized = {
          ...last,
          content: reply,
          workSeconds,
          stage,
          executions: executions ?? last.executions,
          isLiveFinal: true,
        };
        return {
          messagesBySession: {
            ...state.messagesBySession,
            [sessionId]: [...list.slice(0, -1), finalized],
          },
        };
      }

      // Simple chat (bina kisi tool step ke seedha ai_done aaya ho)
      return {
        messagesBySession: {
          ...state.messagesBySession,
          [sessionId]: [
            ...list,
            {
              id: `a-${Date.now()}`,
              role: "assistant",
              content: reply,
              sessionId,
              stage,
              workSeconds,
              executions: executions ?? [],
              isLiveFinal: true,
            },
          ],
        },
      };
    }),
  setPendingMessage: (pendingMessage) => set({ pendingMessage }),
  setActiveSession: (sessionId) => set({ activeSessionId: sessionId }),
  setWorking: (sessionId, isWorking) =>
    set((state) => {
      const key = sessionId ?? NEW_SESSION_KEY;
      if (isWorking) {
        return {
          workingBySession: { ...state.workingBySession, [key]: true },
        };
      }
      const next = { ...state.workingBySession };
      delete next[key];
      return { workingBySession: next };
    }),

  addMessage: (sessionId, message) =>
    set((state) => {
      const existing = state.messagesBySession[sessionId] ?? [];
      return {
        messagesBySession: {
          ...state.messagesBySession,
          [sessionId]: [...existing, message],
        },
      };
    }),
  setMessages: (sessionId, messages) =>
    set((state) => ({
      messagesBySession: {
        ...state.messagesBySession,
        [sessionId]: messages,
      },
    })),
  confirmUserMessage: (realSessionId, message) =>
    set((state) => {
      const existing = state.messagesBySession[realSessionId] ?? [];

      const wasNewChat = state.activeSessionId === null;
      const nextWorking = { ...state.workingBySession };
      if (wasNewChat && nextWorking[NEW_SESSION_KEY]) {
        nextWorking[realSessionId] = true;
        delete nextWorking[NEW_SESSION_KEY];
      }

      return {
        activeSessionId: wasNewChat ? realSessionId : state.activeSessionId,
        workingBySession: nextWorking,
        messagesBySession: {
          ...state.messagesBySession,
          [realSessionId]: [...existing, message],
        },
        pendingMessage: null,
      };
    }),
}));
