import { WorkingOnDisplay } from "@/components/Types/AIMsgBoxTypes";

export type WorkingOnStepStatus = "running" | "success" | "error" | "denied";
export type { WorkingOnDisplay };
export interface WorkingOnStep {
  stepId: string;
  toolName: string; // Logging/analytics ke liye
  label: string; // Spinner text, e.g. "Running command", "Launching Notepad"
  status: WorkingOnStepStatus;
  display?: WorkingOnDisplay; // Sanitized & strict-typed UI/DB payload
  durationMs?: number;
}
export interface UserMessage {
  id: string;
  role: "user";
  content: string;
  createdAt?: string;
  status: "sending" | "success" | "error";
  sessionId: string | null;
  error?: string;
}
export interface AIChatMessage {
  id: string;
  role: "assistant";
  content: string;
  createdAt?: string;
  sessionId: string;
  stage: "executing" | "completed" | "failed" | "aborted";
  workSeconds: number;
  executions?: WorkingOnStep[]; // WOrking on step Typelater after normal text message connection setup
  isLiveFinal?: boolean;
}

interface DbExecution {
  id: string;
  toolName: string;
  status: string;
  summary: string;
  durationMs?: number | null;
  display?: WorkingOnDisplay | null;
}

interface DbMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  workSeconds?: number | null;
  isAborted?: boolean;
  executions?: DbExecution[];
}

export interface DbChatSessionResponse {
  id: string;
  summary?: string | null;
  compactedAt?: string | null;
  messagesSinceCompact?: number;
  messages: DbMessage[];
  hasMore?: boolean;
  nextCursor?: string | null;
}
export type ChatMessage = UserMessage | AIChatMessage;
export type ChatSession = { id: string; title: string };
export interface ChatState {
  activeSessionId: string | null;
  messagesBySession: Record<string, ChatMessage[]>;
  workingBySession: Record<string, boolean>;
  hasMoreBySession: Record<string, boolean>;
  nextCursorBySession: Record<string, string | null>;
  loadingMoreBySession: Record<string, boolean>;
  messagesSinceCompactBySession: Record<string, number>;
  compactedAtBySession: Record<string, string | null>;
  pendingMessage: UserMessage | null;
  sessions: ChatSession[];
  loadChatSession: () => Promise<void>;
  loadMoreMessages: (sessionId: string) => Promise<number>;
  markSessionCompacted: (sessionId: string, compactedAt: string | null) => void;
  fetchChatSessions: () => Promise<void>;
  upsertLiveStep: (sessionId: string, step: WorkingOnStep) => void;
  finalizeAIMessage: (
    sessionId: string,
    payload: {
      reply: string;
      workSeconds: number;
      stage: "completed" | "failed" | "aborted";
      executions?: WorkingOnStep[];
    },
  ) => void;
  setPendingMessage: (pendingMessage: UserMessage | null) => void;
  setActiveSession: (sessionId: string | null) => void;
  setWorking: (sessionId: string | null, working: boolean) => void;
  addMessage: (sessionId: string, message: ChatMessage) => void;
  setMessages: (sessionId: string, messages: ChatMessage[]) => void;
  confirmUserMessage: (realSessionId: string, message: ChatMessage) => void;
}
