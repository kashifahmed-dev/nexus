import { create } from "zustand";
import { ChatState } from "./types/chatStore.types";

export const useChatStore = create<ChatState>((set) => ({
  activeSessionId: null,
  messagesBySession: {},
  isWorking: false,
  pendingMessage: null,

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
            },
          ],
        },
      };
    }),
  setPendingMessage: (pendingMessage) => set({ pendingMessage }),
  setActiveSession: (sessionId) => set({ activeSessionId: sessionId }),
  setWorking: (isWorking) => set({ isWorking }),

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

      return {
        activeSessionId: wasNewChat ? realSessionId : state.activeSessionId,
        messagesBySession: {
          ...state.messagesBySession,
          [realSessionId]: [...existing, message],
        },
        pendingMessage: null,
      };
    }),
}));
