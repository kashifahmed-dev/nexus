"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import UserMsg from "@/components/chat/UserMsg";
import AIMsgBox from "@/components/chat/AIMsgBox/AIMsgBox";
import InputSendBox from "@/components/chat/UI/InputSendBox";
import { wsService } from "@/services/websocket/ws.service";
import { useDeviceStore } from "@/store/device.store";
import { useChatStore } from "@/store/chatData.store";
import {
  AIChatMessage,
  ChatMessage,
  UserMessage,
} from "@/store/chatStore.types";

// const testMessages: SimpleMessage[] = [
//   { content: "hello from user", id: 1, role: "user" },
//   { content: "hello from assistant", id: 2, role: "assistant" },
//   { content: "who are you", id: 3, role: "user" },
//   {
//     content:
//       "I am Nexus , your personal Desktop Asistant what can i do for you.",
//     id: 4,
//     role: "assistant",
//   },
// ];
export default function ChatPage() {
  // Chat Store States
  const {
    messagesBySession,
    activeSessionId,
    confirmUserMessage,
    isWorking,
    setWorking,
    addMessage,
  } = useChatStore();
  //Device Store States
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId);
  const devices = useDeviceStore((s) => s.devices);
  const activeDeviceId = selectedDeviceId ?? devices[0]?.id;

  // Bottom Reference for auto scroll
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Use States
  const messages = useMemo(() => {
    return activeSessionId ? (messagesBySession[activeSessionId] ?? []) : [];
  }, [activeSessionId, messagesBySession]); // Prevent Reassignment on each Render ---> useMemo (memory)
  const [input, setInput] = useState("");
  const [pendingMessage, setPendingMessage] = useState<UserMessage | null>(
    null,
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const offUser = wsService.on("new_user_message", (payload) => {
      setPendingMessage(null);
      confirmUserMessage(payload.sessionId, {
        id: `u-${Date.now()}`,
        role: "user",
        content: payload.message.content,
        createdAt: payload.message.timestamp,
        sessionId: payload.sessionId,
        status: "success",
      });
    });
    const offDone = wsService.on("ai_done", (payload) => {
      setWorking(false);
      if (payload.sessionId) {
        addMessage(payload.sessionId, {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: payload.reply,
          sessionId: payload.sessionId,
          stage: payload.stage,
          workSeconds: payload.workSeconds,
        });
        return;
      }
      setPendingMessage((prev) =>
        prev ? { ...prev, status: "error", error: payload.reply } : null,
      );
    });
    return () => {
      offUser();
      offDone();
    };
  }, [addMessage, confirmUserMessage, setWorking]);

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

  return (
    <main className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto flex flex-col gap-6">
          {messages.map((msg) =>
            msg.role === "user" ? (
              <UserMsg status={msg.status} key={msg.id} content={msg.content} />
            ) : (
              <AIMsgBox key={msg.id} textMsg={msg.content} />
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
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="px-4 sm:px-6 pb-5 pt-2">
        <div className="max-w-3xl mx-auto">
          <InputSendBox
            value={input}
            onChange={setInput}
            onSend={handleSend}
            isRunning={isWorking}
          />
        </div>
      </div>
    </main>
  );
}
