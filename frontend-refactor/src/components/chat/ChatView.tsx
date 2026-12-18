"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import UserMsg from "@/components/chat/UserMsg";
import AIMsgBox from "@/components/chat/AIMsgBox/AIMsgBox";
import InputSendBox from "@/components/chat/UI/InputSendBox";
import { wsService } from "@/services/websocket/ws.service";
import { useDeviceStore } from "@/store/device.store";
import { useChatStore } from "@/store/chatData.store";
import type { ChatMessage } from "@/store/types/chatStore.types";

const previewMessages: ChatMessage[] = [
  {
    id: "preview-user-message",
    role: "user",
    content: "Open Notepad on my Windows PC.",
    status: "success",
    sessionId: "preview-session",
  },
  {
    id: "preview-assistant-message",
    role: "assistant",
    content: "Notepad is open on your paired Windows PC.",
    stage: "completed",
    workSeconds: 1,
    sessionId: "preview-session",
    executions: [
      {
        stepId: "preview-launch-app",
        toolName: "launch_app",
        label: "Launched Notepad",
        status: "success",
        durationMs: 320,
        display: {
          kind: "tool",
          toolName: "launch_app",
          summary: "Notepad launched successfully",
          details: { appName: "Notepad" },
        },
      },
    ],
  },
];

export default function ChatView({
  sessionId = null,
  preview = false,
}: {
  sessionId?: string | null;
  preview?: boolean;
}) {
  const {
    messagesBySession,
    activeSessionId,
    isWorking,
    setWorking,
    setActiveSession,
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
    if (preview) return previewMessages;
    return activeSessionId ? (messagesBySession[activeSessionId] ?? []) : [];
  }, [activeSessionId, messagesBySession, preview]); // Prevent Reassignment on each Render ---> useMemo (memory)
  const [input, setInput] = useState("");

  useEffect(() => {
    if (preview) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, preview]);
  useEffect(() => {
    if (preview) return;
    setActiveSession(sessionId);
  }, [preview, sessionId, setActiveSession]);

  const handleStop = () => {
    if (!activeSessionId) return;
    wsService.send({ type: "stop_ai", sessionId: activeSessionId });
  };
  const handleSend = () => {
    const content = input.trim();
    const device = devices.find((d) => d.id === activeDeviceId);
    if (!content || isWorking) return;
    if (!device || !device.online || !device.service || !device.isUnlocked) {
      setPendingMessage({
        id: `u-${Date.now()}`,
        role: "user",
        content,
        sessionId: activeSessionId,
        status: "error",
        error: !device?.online
          ? "Device is offline"
          : !device.service
            ? "Service is disabled on this device"
            : "Device is currently locked",
      });
      return;
    }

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
          {!preview && pendingMessage && pendingMessage.sessionId === activeSessionId && (
            <div className="flex flex-col items-end gap-1">
              <UserMsg
                status={pendingMessage.status}
                content={pendingMessage.content}
              />
              {pendingMessage.status === "error" && (
                <span className="text-xs text-status-offline px-1">
                  {pendingMessage.error}
                </span>
              )}
            </div>
          )}
          {!preview && isWorking &&
            activeSessionId === sessionId &&
            messages[messages.length - 1]?.role !== "assistant" && (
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
            disabled={preview}
          />
        </div>
      </div>
    </main>
  );
}
