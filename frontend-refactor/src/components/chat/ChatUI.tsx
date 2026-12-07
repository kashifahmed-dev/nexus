"use client";

import React, { useEffect, useRef, useState } from "react";
import UserMsg from "./UserMsg";
import AIMsg, { ExecutionStep } from "./AIMsg";
import InputSendBox from "./UI/InputSendBox";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
  workSeconds?: number;
  isWorking?: boolean;
  isAborted?: boolean;
  steps?: ExecutionStep[];
};

const DEMO_MESSAGES: ChatMessage[] = [
  {
    id: "demo-1",
    role: "user",
    content: "Check my PC specs and see if VS Code is running.",
    timestamp: "2:36 PM",
  },
  {
    id: "demo-2",
    role: "assistant",
    content:
      "Your companion device is online. CPU usage is at 14%, 16 GB RAM available, and VS Code is currently running in the background.",
    workSeconds: 5,
    steps: [
      { id: "s1", label: "Ran system_info check", kind: "terminal", status: "done" },
      { id: "s2", label: "Captured active window state", kind: "screen", status: "done" },
    ],
  },
];

export type ChatUIProps = {
  messages?: ChatMessage[];
  onSendMessage?: (content: string) => void;
  onStop?: () => void;
  isRunning?: boolean;
  taskCount?: number;
  terminalCount?: number;
};

const ChatUI = ({
  messages,
  onSendMessage,
  onStop,
  isRunning = false,
  taskCount = 0,
  terminalCount = 0,
}: ChatUIProps) => {
  const [demoMessages, setDemoMessages] = useState<ChatMessage[]>(DEMO_MESSAGES);
  const [demoRunning, setDemoRunning] = useState(false);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const demoTimersRef = useRef<NodeJS.Timeout[]>([]);

  const renderedMessages = messages ?? demoMessages;
  const activeRunning = messages ? isRunning : demoRunning;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [renderedMessages]);

  useEffect(() => {
    return () => {
      demoTimersRef.current.forEach(clearTimeout);
    };
  }, []);

  const handleDemoStop = () => {
    demoTimersRef.current.forEach(clearTimeout);
    demoTimersRef.current = [];
    setDemoRunning(false);
    setDemoMessages((prev) =>
      prev.map((m) =>
        m.isWorking
          ? {
              ...m,
              isWorking: false,
              isAborted: true,
              content: m.content || "Process was stopped by user.",
            }
          : m,
      ),
    );
  };

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    if (onSendMessage) {
      onSendMessage(trimmed);
      setInput("");
      return;
    }

    const userId = `local-u-${Date.now()}`;
    const aiId = `local-a-${Date.now() + 1}`;
    const timeLabel = new Date().toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });

    setDemoMessages((prev) => [
      ...prev,
      { id: userId, role: "user", content: trimmed, timestamp: timeLabel },
      {
        id: aiId,
        role: "assistant",
        content: "Running your request on the connected companion device...",
        isWorking: true,
        steps: [
          { id: "d1", label: "Ran echo check...", kind: "terminal", status: "done" },
          { id: "d2", label: "Capturing Screen", kind: "screen", status: "running" },
          { id: "d3", label: "Finalizing...", kind: "finalize", status: "running" },
        ],
      },
    ]);
    setInput("");
    setDemoRunning(true);

    const timer = setTimeout(() => {
      setDemoRunning(false);
      setDemoMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? {
                ...m,
                isWorking: false,
                workSeconds: 2,
                content:
                  "Completed demo execution cleanly. Wire WebSocket events here to stream real companion tool steps.",
                steps: m.steps?.map((s) => ({ ...s, status: "done" })),
              }
            : m,
        ),
      );
    }, 2000);
    demoTimersRef.current.push(timer);
  };

  return (
    <div className="relative flex flex-col h-full w-full bg-brand-base overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_45%,rgba(168,85,247,0.16),rgba(18,12,34,0.35)_55%,transparent_80%)]"
      />

      <div className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto flex flex-col gap-6">
          {renderedMessages.map((msg) =>
            msg.role === "user" ? (
              <UserMsg
                key={msg.id}
                content={msg.content}
                timestamp={msg.timestamp}
              />
            ) : (
              <AIMsg
                key={msg.id}
                content={msg.content}
                workSeconds={msg.workSeconds}
                isWorking={msg.isWorking}
                isAborted={msg.isAborted}
                steps={msg.steps}
              />
            ),
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="relative z-10 px-4 sm:px-6 pb-5 pt-2">
        <div className="max-w-3xl mx-auto">
          <InputSendBox
            value={input}
            onChange={setInput}
            onSend={handleSend}
            onStop={onStop ?? handleDemoStop}
            isRunning={activeRunning}
            taskCount={taskCount}
            terminalCount={terminalCount}
          />
        </div>
      </div>
    </div>
  );
};

export default ChatUI;
