"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/userData.store";
import { wsService } from "@/services/websocket/ws.service";
import { useChatStore } from "@/store/chatData.store";

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { token, _hasHydrated } = useAuthStore();
  const router = useRouter();

  const { activeSessionId, loadChatSession } = useChatStore();
  const [isLoading, setIsLoading] = useState(false);

  //  WebSocket chat listeners
  useEffect(() => {
    if (!_hasHydrated || !token) return;
    const offUser = wsService.on("new_user_message", (payload) => {
      const store = useChatStore.getState();
      const wasNewChat = store.activeSessionId === null;
      useChatStore.getState().fetchChatSessions();
      store.confirmUserMessage(payload.sessionId, {
        id: `u-${Date.now()}`,
        role: "user",
        content: payload.message.content,
        createdAt: payload.message.timestamp,
        sessionId: payload.sessionId,
        status: "success",
      });

      if (wasNewChat) {
        router.replace(`/chat/${payload.sessionId}`);
      }
    });

    const offData = wsService.on("ai_data", (payload) => {
      const store = useChatStore.getState();
      const sid = payload.sessionId || store.activeSessionId;
      if (!sid) return;

      for (const step of payload.data?.executions ?? []) {
        store.upsertLiveStep(sid, step);
      }
    });

    const offDone = wsService.on("ai_done", (payload) => {
      const store = useChatStore.getState();
      store.setWorking(payload.sessionId || null, false);

      if (payload.sessionId) {
        store.finalizeAIMessage(payload.sessionId, {
          reply: payload.reply,
          workSeconds: payload.workSeconds,
          stage: payload.isAborted ? "aborted" : "completed",
          executions: payload.executions,
        });
        return;
      }

      if (store.pendingMessage) {
        store.setPendingMessage({
          ...store.pendingMessage,
          status: "error",
          error: payload.reply,
        });
      }
    });

    const offStopped = wsService.on("stoped_response", (payload) => {
      const store = useChatStore.getState();
      store.setWorking(payload.sessionId || null, false);
      if (payload.sessionId) {
        store.finalizeAIMessage(payload.sessionId, {
          reply: "Process was stopped by user.",
          workSeconds: 0,
          stage: "aborted",
        });
      }
    });

    return () => {
      offUser();
      offData();
      offDone();
      offStopped();
    };
  }, [_hasHydrated, token, router]);

  // 2. Load chat history when activeSessionId changes
  useEffect(() => {
    if (!_hasHydrated || !token || !activeSessionId) {
      const raf = requestAnimationFrame(() => setIsLoading(false));
      return () => cancelAnimationFrame(raf);
    }

    // Already cached in store — no need to refetch or show spinner
    const cached = useChatStore.getState().messagesBySession[activeSessionId];
    if (cached && cached.length > 0) {
      const raf = requestAnimationFrame(() => setIsLoading(false));
      return () => cancelAnimationFrame(raf);
    }

    let isCancelled = false;

    const loadChat = async () => {
      await Promise.resolve();
      if (isCancelled) return;
      setIsLoading(true);
      try {
        await loadChatSession();
      } catch (error) {
        if (!isCancelled) {
          console.error("Failed to load chat history:", error);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadChat();

    return () => {
      isCancelled = true;
    };
  }, [_hasHydrated, token, activeSessionId, loadChatSession]);

  return (
    <div className="flex-1 min-h-0 w-full flex overflow-hidden">
      {!_hasHydrated || !token || isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 bg-brand-base">
          <span className="w-6 h-6 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
          <div className="text-sm text-brand-glow/75">
            Loading chat please wait ...
          </div>
          {/* Keeps child route mounted so ChatSessionContent can sync params.id -> activeSessionId */}
          <div className="hidden">{children}</div>
        </div>
      ) : (
        children
      )}
    </div>
  );
}
