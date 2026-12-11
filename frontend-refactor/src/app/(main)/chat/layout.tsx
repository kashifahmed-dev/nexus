"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/userData.store";
import { useDeviceStore } from "@/store/device.store";
import { wsService } from "@/services/websocket/ws.service";
import { useChatStore } from "@/store/chatData.store";
import {
  ChatMessage,
  WorkingOnDisplay,
  WorkingOnStepStatus,
} from "@/store/types/chatStore.types";
import { apiRequest } from "@/lib/api";

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { token, _hasHydrated } = useAuthStore();
  const router = useRouter();
  const { fetchDevices } = useDeviceStore();
  useEffect(() => {
    if (!_hasHydrated || !token) return;
    const offUser = wsService.on("new_user_message", (payload) => {
      const store = useChatStore.getState();
      const wasNewChat = store.activeSessionId === null;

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
      store.setWorking(false);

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
      store.setWorking(false);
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

  useEffect(() => {
    if (!_hasHydrated) return;

    if (!token) {
      router.push("/auth");
      return;
    }
    fetchDevices().then((devices) => {
      if (devices.length === 0) {
        router.push("/device-setup");
      } else if (devices.some((d) => !d.secretHash)) {
        router.push("/device-setup?step=pin");
      }
    });
    wsService.connect();
  }, [token, _hasHydrated, router, fetchDevices]);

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

  interface DbChatSessionResponse {
    id: string;
    messages: DbMessage[];
  }
  const [isLoading, setIsloading] = useState(true);
  const { activeSessionId, setMessages, messagesBySession } = useChatStore();
  const loadChat = async () => {
    if (!activeSessionId) return;
    try {
      const res = await apiRequest<DbChatSessionResponse>(
        `/chat/${activeSessionId}`,
        { method: "GET" },
      );
      if (!res.success || !res.data?.messages) return;

      const mapped: ChatMessage[] = res.data.messages.map((m) =>
        m.role === "user"
          ? {
              id: m.id,
              role: "user",
              content: m.content,
              sessionId: activeSessionId,
              status: "success",
            }
          : {
              id: m.id,
              role: "assistant",
              content: m.content,
              sessionId: activeSessionId,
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

      setMessages(activeSessionId, mapped);
    } catch (error) {
      console.error("Failed to load chat history:", error);
    } finally {
      setIsloading(false);
    }
  };

  useEffect(() => {
    console.log("Active Chat sessionid: ", activeSessionId);
    if (!activeSessionId) {
      setIsloading(false);
      return;
    }
    if ((messagesBySession[activeSessionId]?.length ?? 0) > 0) {
      setIsloading(false);
      return;
    }

    loadChat();
  }, [activeSessionId, messagesBySession]);
  return (
    <div className="flex-1 min-h-0 w-full flex overflow-hidden">
      {!_hasHydrated || !token || isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center bg-brand-base">
          <span className="w-6 h-6 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
          <div className="flex justify-center items-center">
            Loading chat please wait ...
          </div>
          <div className="hidden">{children}</div>
        </div>
      ) : (
        children
      )}
    </div>
  );
}
