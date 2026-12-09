import { create } from "zustand";
import { ChatState } from "./types/chatStore.types";

export const useChatStore = create<ChatState>((set) => ({
  activeSessionId: null,
  messagesBySession: {},
  isWorking: false,
  pendingMessage: null,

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
