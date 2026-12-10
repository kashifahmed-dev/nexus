"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import UserMsg from "@/components/chat/UserMsg";
import AIMsgBox from "@/components/chat/AIMsgBox/AIMsgBox";
import InputSendBox from "@/components/chat/UI/InputSendBox";
import { wsService } from "@/services/websocket/ws.service";
import { useDeviceStore } from "@/store/device.store";
import { useChatStore } from "@/store/chatData.store";
import {
  ChatMessage,
  UserMessage,
  WorkingOnDisplay,
  WorkingOnStepStatus,
} from "@/store/types/chatStore.types";
import { apiRequest } from "@/lib/api";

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

export default function ChatView({
  sessionId = null,
}: {
  sessionId?: string | null;
}) {
  const {
    messagesBySession,
    activeSessionId,
    isWorking,
    setWorking,
    setActiveSession,
    setMessages,
  } = useChatStore();
  //Device Store States
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId);
  const devices = useDeviceStore((s) => s.devices);
  const activeDeviceId = selectedDeviceId ?? devices[0]?.id;
  const pendingMessage = useChatStore((state) => state.pendingMessage);
  const setPendingMessage = useChatStore((state) => state.setPendingMessage);
  // Bottom Reference for auto scroll
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Use States
  const messages = useMemo(() => {
    return activeSessionId ? (messagesBySession[activeSessionId] ?? []) : [];
  }, [activeSessionId, messagesBySession]); // Prevent Reassignment on each Render ---> useMemo (memory)
  const [input, setInput] = useState("");

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);
  useEffect(() => {
    setActiveSession(sessionId);
  }, [sessionId, setActiveSession]);

  const handleStop = () => {
    if (!activeSessionId) return;
    wsService.send({ type: "stop_ai", sessionId: activeSessionId });
  };
  const handleSend = () => {
    const content = input.trim();
    if (!content || isWorking) return;
    setPendingMessage({
      id: `u-${Date.now()}`,
      role: "user",
      content,
      sessionId: activeSessionId,
      status: "sending",
    });

    setInput("");
    setWorking(true);

    wsService.send({
      type: "chat_send",
      content,
      deviceId: activeDeviceId,
      sessionId: activeSessionId ?? undefined,
    });
  };
  useEffect(() => {
    if (!sessionId) return;
    if ((messagesBySession[sessionId]?.length ?? 0) > 0) return;

    const loadChat = async () => {
      try {
        const res = await apiRequest<DbChatSessionResponse>(
          `/chat/${sessionId}`,
          { method: "GET" },
        );
        if (!res.success || !res.data?.messages) return;

        const mapped: ChatMessage[] = res.data.messages.map((m) =>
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
              },
        );

        setMessages(sessionId, mapped);
      } catch (error) {
        console.error("Failed to load chat history:", error);
      }
    };

    loadChat();
  }, [sessionId]);
  return (
    <main className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto flex flex-col gap-6">
          {messages.map((msg) =>
            msg.role === "user" ? (
              <UserMsg status={msg.status} key={msg.id} content={msg.content} />
            ) : (
              <AIMsgBox
                key={msg.id}
                textMsg={msg.content}
                steps={msg.executions}
                workSeconds={msg.workSeconds}
                isWorking={msg.stage === "executing"}
                isAborted={msg.stage === "aborted"}
              />
            ),
          )}
          {pendingMessage && (
            <div className="flex flex-col items-end gap-1">
              <UserMsg
                status={pendingMessage.status}
                content={pendingMessage.content}
              />
              {pendingMessage.status === "error" && (
                <span className="text-xs text-red-400 px-1">
                  {pendingMessage.error}
                </span>
              )}
            </div>
          )}
          {isWorking && messages[messages.length - 1]?.role !== "assistant" && (
            <AIMsgBox
              textMsg=""
              isWorking
              steps={[
                {
                  stepId: "think",
                  toolName: "think",
                  label: "Thinking...",
                  status: "running",
                },
              ]}
            />
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="px-4 sm:px-6 pb-5 pt-2">
        <div className="max-w-3xl mx-auto">
          <InputSendBox
            value={input}
            onChange={setInput}
            onSend={handleSend}
            onStop={handleStop}
            isRunning={isWorking}
          />
        </div>
      </div>
    </main>
  );
}
