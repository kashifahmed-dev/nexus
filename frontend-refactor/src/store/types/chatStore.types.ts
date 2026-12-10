import { toolNames } from "@/components/Types/AIMsgBoxTypes";

export type WorkingOnStepStatus = "running" | "success" | "error" | "denied";
export type WorkingOnDisplay =
  | {
      kind: "terminal";
      command: string;
      output?: string;
      exitCode?: number;
      truncated?: boolean;
    }
  | {
      kind: "sources";
      query?: string;
      items: Array<{ title: string; url: string; snippet?: string }>;
    }
  | {
      kind: "media";
      imageUrl: string;
      caption?: string;
    }
  | {
      kind: "tool"; // Universal fallback for 80% tools (launch_app, search, etc.)
      toolName: toolNames;
      summary: string;
      details?: Record<string, string | number | boolean>;
    };
export interface WorkingOnStep {
  stepId: string;
  toolName: toolNames; // Logging/analytics ke liye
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
}
export type ChatMessage = UserMessage | AIChatMessage;

export interface ChatState {
  activeSessionId: string | null;
  messagesBySession: Record<string, ChatMessage[]>;
  isWorking: boolean;
  pendingMessage: UserMessage | null;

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
  setWorking: (working: boolean) => void;
  addMessage: (sessionId: string, message: ChatMessage) => void;
  setMessages: (sessionId: string, messages: ChatMessage[]) => void;
  confirmUserMessage: (realSessionId: string, message: ChatMessage) => void;
}
