import { create } from "zustand";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
}
export interface PendingMessage extends ChatMessage {
  status: "sending" | "error";
  sessionId: string | null;
  error?: string;
}

interface ChatState {
  activeSessionId: string | null;
  messagesBySession: Record<string, ChatMessage[]>;
  pendingMessage: PendingMessage | null;
  isWorking: boolean;

  setActiveSession: (sessionId: string | null) => void;
  setWorking: (working: boolean) => void;
  setPendingMessage: (msg: PendingMessage | null) => void;
  addMessage: (sessionId: string, message: ChatMessage) => void;
  setMessages: (sessionId: string, messages: ChatMessage[]) => void;
  confirmUserMessage: (realSessionId: string, message: ChatMessage) => void;
}
export const useChatStore = create<ChatState>((set) => ({
  activeSessionId: null,
  messagesBySession: {},
  pendingMessage: null,
  isWorking: false,

  setActiveSession: (sessionId) => set({ activeSessionId: sessionId }),
  setWorking: (isWorking) => set({ isWorking }),

  setPendingMessage: (pendingMessage) => set({ pendingMessage }),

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
      const isOurPending =
        state.pendingMessage !== null &&
        state.pendingMessage.content === message.content &&
        (state.pendingMessage.sessionId === null ||
          state.pendingMessage.sessionId === realSessionId);

      const wasNewChat =
        isOurPending &&
        state.pendingMessage?.sessionId === null &&
        state.activeSessionId === null;

      return {
        pendingMessage: isOurPending ? null : state.pendingMessage,
        activeSessionId: wasNewChat ? realSessionId : state.activeSessionId,
        messagesBySession: {
          ...state.messagesBySession,
          [realSessionId]: [...existing, message],
        },
      };
    }),
}));
