"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/userData.store";
import { useDeviceStore } from "@/store/device.store";
import { wsService } from "@/services/websocket/ws.service";
import { useChatStore } from "@/store/chatData.store";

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
  return (
    <div className="flex-1 min-h-0 w-full flex overflow-hidden">
      {!_hasHydrated || !token ? (
        <div className="flex-1 flex items-center justify-center bg-brand-base">
          <span className="w-6 h-6 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
          <div className="hidden">{children}</div>
        </div>
      ) : (
        children
      )}
    </div>
  );
}
