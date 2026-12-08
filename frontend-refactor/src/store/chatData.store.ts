import { create } from "zustand";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
}
export interface PendingMessage {
  id: string;
  sessionId: string | null;
  content: string;
  status: "sending" | "error";
  error?: string;
}
export const TEMP_SESSION_KEY = "new";
interface ChatState {
  activeSessionId: string | null;
  messagesBySession: Record<string, ChatMessage[]>;
  isWorking: boolean;
  setActiveSession: (sessionId: string | null) => void;
  setWorking: (working: boolean) => void;
  addMessage: (sessionId: string, message: ChatMessage) => void;
  setMessages: (sessionId: string, messages: ChatMessage[]) => void;
}
export const useChatStore = create<ChatState>((set) => ({
  activeSessionId: null,
  messagesBySession: {},
  isWorking: false,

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
}));
