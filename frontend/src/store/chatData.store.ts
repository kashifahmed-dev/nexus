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
const CHAT_PAGE_LIMIT = 10;

const mapDbMessage = (
  m: DbChatSessionResponse["messages"][number],
  sessionId: string,
): ChatMessage =>
  m.role === "user"
    ? {
        id: m.id,
        role: "user",
        content: m.content,
        sessionId,
        status: "success",
      }
    : {
        id: m.id,
        role: "assistant",
        content: m.content,
        sessionId,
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
      };

export const useChatStore = create<ChatState>((set, get) => ({
  activeSessionId: null,
  messagesBySession: {},
  workingBySession: {},
  hasMoreBySession: {},
  nextCursorBySession: {},
  loadingMoreBySession: {},
  messagesSinceCompactBySession: {},
  compactedAtBySession: {},
  pendingMessage: null,
  sessions: [],
  loadChatSession: async () => {
    const currentActiveSessionId = get().activeSessionId;
    if (!currentActiveSessionId) return;
    const res = await apiRequest<DbChatSessionResponse>(
      `/chat/${currentActiveSessionId}?limit=${CHAT_PAGE_LIMIT}`,
      { method: "GET" },
    );
    if (!res.success || !res.data?.messages) return;
    const mapped = res.data.messages.map((m) =>
      mapDbMessage(m, currentActiveSessionId),
    );
    const hasMore = Boolean(res.data.hasMore);
    const nextCursor =
      res.data.nextCursor ?? (hasMore ? (mapped[0]?.id ?? null) : null);

    set((state) => ({
      messagesBySession: {
        ...state.messagesBySession,
        [currentActiveSessionId]: mapped,
      },
      hasMoreBySession: {
        ...state.hasMoreBySession,
        [currentActiveSessionId]: hasMore,
      },
      nextCursorBySession: {
        ...state.nextCursorBySession,
        [currentActiveSessionId]: nextCursor,
      },
      messagesSinceCompactBySession: {
        ...state.messagesSinceCompactBySession,
        [currentActiveSessionId]:
          typeof res.data?.messagesSinceCompact === "number"
            ? res.data.messagesSinceCompact
            : mapped.length,
      },
      compactedAtBySession: {
        ...state.compactedAtBySession,
        [currentActiveSessionId]: res.data?.compactedAt ?? null,
      },
    }));
  },
  markSessionCompacted: (sessionId, compactedAt) =>
    set((state) => ({
      messagesSinceCompactBySession: {
        ...state.messagesSinceCompactBySession,
        [sessionId]: 0,
      },
      compactedAtBySession: {
        ...state.compactedAtBySession,
        [sessionId]: compactedAt,
      },
    })),
  loadMoreMessages: async (sessionId) => {
    const state = get();
    if (state.loadingMoreBySession[sessionId]) return 0;
    const cursor = state.nextCursorBySession[sessionId];
    if (!cursor) return 0;

    set((s) => ({
      loadingMoreBySession: { ...s.loadingMoreBySession, [sessionId]: true },
    }));

    try {
      const res = await apiRequest<DbChatSessionResponse>(
        `/chat/${sessionId}?limit=${CHAT_PAGE_LIMIT}&cursor=${encodeURIComponent(cursor)}`,
        { method: "GET" },
      );

      if (!res.success || !res.data?.messages) {
        return 0;
      }

      const incoming = res.data.messages.map((m) => mapDbMessage(m, sessionId));
      const existing = get().messagesBySession[sessionId] ?? [];
      const existingIds = new Set(existing.map((m) => m.id));
      const uniqueOlder = incoming.filter((m) => !existingIds.has(m.id));
      const hasMore = Boolean(res.data.hasMore);
      const nextCursor =
        res.data.nextCursor ??
        (hasMore ? (uniqueOlder[0]?.id ?? incoming[0]?.id ?? null) : null);

      set((s) => ({
        messagesBySession: {
          ...s.messagesBySession,
          [sessionId]: [...uniqueOlder, ...existing],
        },
        hasMoreBySession: {
          ...s.hasMoreBySession,
          [sessionId]: hasMore,
        },
        nextCursorBySession: {
          ...s.nextCursorBySession,
          [sessionId]: nextCursor,
        },
      }));

      return uniqueOlder.length;
    } finally {
      set((s) => ({
        loadingMoreBySession: { ...s.loadingMoreBySession, [sessionId]: false },
      }));
    }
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
          messagesSinceCompactBySession: {
            ...state.messagesSinceCompactBySession,
            [sessionId]:
              (state.messagesSinceCompactBySession[sessionId] ?? 0) + 1,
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
        messagesSinceCompactBySession: {
          ...state.messagesSinceCompactBySession,
          [sessionId]:
            (state.messagesSinceCompactBySession[sessionId] ?? 0) + 1,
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
      const currentCount = state.messagesSinceCompactBySession[sessionId] ?? 0;
      return {
        messagesBySession: {
          ...state.messagesBySession,
          [sessionId]: [...existing, message],
        },
        messagesSinceCompactBySession: {
          ...state.messagesSinceCompactBySession,
          [sessionId]: currentCount + 1,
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
        messagesSinceCompactBySession: {
          ...state.messagesSinceCompactBySession,
          [realSessionId]:
            (state.messagesSinceCompactBySession[realSessionId] ?? 0) + 1,
        },
        pendingMessage: null,
      };
    }),
}));
