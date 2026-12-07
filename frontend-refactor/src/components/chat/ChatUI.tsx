"use client";

import React, { useEffect, useRef, useState } from "react";
import UserMsg from "./UserMsg";
import AIMsg, { ExecutionStep } from "./AIMsg";
import InputSendBox from "./UI/InputSendBox";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  workingOn?: string;
  timestamp?: string;
  workSeconds?: number;
  isWorking?: boolean;
  isAborted?: boolean;
  steps?: ExecutionStep[];
};

const DEMO_SCREEN_PREVIEW =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#080711"/>
          <stop offset="100%" stop-color="#18112e"/>
        </linearGradient>
      </defs>
      <rect width="640" height="360" rx="12" fill="url(#bg)"/>
      <rect x="24" y="24" width="592" height="36" rx="8" fill="#120c22" stroke="#4c227b"/>
      <circle cx="44" cy="42" r="5" fill="#ef4444"/>
      <circle cx="62" cy="42" r="5" fill="#f59e0b"/>
      <circle cx="80" cy="42" r="5" fill="#10b981"/>
      <text x="104" y="47" fill="#d8b4fe" font-family="monospace" font-size="13">Visual Studio Code - Nexus</text>
      <rect x="24" y="76" width="160" height="256" rx="8" fill="#120c22" stroke="#4c227b" stroke-opacity="0.5"/>
      <rect x="200" y="76" width="416" height="256" rx="8" fill="#0d0a1a" stroke="#4c227b" stroke-opacity="0.5"/>
      <text x="224" y="114" fill="#c084fc" font-family="monospace" font-size="14">Screen Capture Preview (1920x1080)</text>
      <text x="224" y="142" fill="#9ca3af" font-family="monospace" font-size="12">display_content returned live desktop frame</text>
    </svg>`,
  );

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
      {
        id: "s0",
        label: "Thought",
        kind: "thought",
        durationSeconds: 2,
        status: "done",
      },
      {
        id: "s1",
        toolName: "system_info",
        label: "Check system specs and VS Code process",
        kind: "terminal",
        status: "done",
        input:
          "Get-CimInstance Win32_Processor | Select-Object LoadPercentage; Get-Process Code -ErrorAction SilentlyContinue | Select-Object ProcessName, Id",
        output:
          "LoadPercentage : 14\n\nProcessName  Id\n-----------  --\nCode         18420",
      },
      {
        id: "s2",
        toolName: "terminal",
        label: "Check active node processes",
        kind: "terminal",
        status: "done",
        input: "Get-Process node -ErrorAction SilentlyContinue | Select-Object Id, ProcessName",
        output: "   Id ProcessName\n   -- -----------\n14210 node\n19304 node",
      },
      {
        id: "s3",
        toolName: "terminal",
        label: "Verify repository branch and status",
        kind: "terminal",
        status: "done",
        input: "git status --short",
        output: "On branch full-refactor\nnothing to commit, working tree clean",
      },
      {
        id: "s4",
        toolName: "display_content",
        label: "Capture active desktop state",
        kind: "screen",
        status: "done",
        input: "display_content --screen primary",
        output: "Captured 1920x1080 frame (active window: Visual Studio Code)",
        imageUrl: DEMO_SCREEN_PREVIEW,
      },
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
        content: "",
        isWorking: true,
        steps: [],
      },
    ]);
    setInput("");
    setDemoRunning(true);

    const t0 = setTimeout(() => {
      setDemoMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? {
                ...m,
                steps: [
                  {
                    id: "d1",
                    toolName: "system_info",
                    label: "Inspecting CPU and memory",
                    kind: "terminal",
                    status: "running",
                    input: "system_info --summary",
                  },
                ],
              }
            : m,
        ),
      );
    }, 1800);

    const t1 = setTimeout(() => {
      setDemoMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? {
                ...m,
                steps: [
                  {
                    id: "d1",
                    toolName: "system_info",
                    label: "Inspecting CPU and memory",
                    kind: "terminal",
                    status: "done",
                    input: "system_info --summary",
                    output: "CPU: 14% | RAM: 16 GB Free | Device: Online",
                  },
                  {
                    id: "d2",
                    toolName: "terminal",
                    label: "Checking workspace status",
                    kind: "terminal",
                    status: "running",
                    input: "git status --short",
                  },
                ],
              }
            : m,
        ),
      );
    }, 4200);

    const t2 = setTimeout(() => {
      setDemoMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? {
                ...m,
                steps: [
                  ...(m.steps || []).map((s) =>
                    s.id === "d2"
                      ? {
                          ...s,
                          status: "done" as const,
                          output: "On branch full-refactor (clean working tree)",
                        }
                      : s,
                  ),
                  {
                    id: "d3",
                    toolName: "terminal",
                    label: "Verify recent git commits",
                    kind: "terminal",
                    status: "running",
                    input: "git log -n 2 --oneline",
                  },
                ],
              }
            : m,
        ),
      );
    }, 6200);

    const t2b = setTimeout(() => {
      setDemoMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? {
                ...m,
                steps: [
                  ...(m.steps || []).map((s) =>
                    s.id === "d3"
                      ? {
                          ...s,
                          status: "done" as const,
                          output:
                            "33037cc style(frontend): refine auth layout\n980b31d feat(frontend): design chat UI",
                        }
                      : s,
                  ),
                  {
                    id: "d4",
                    toolName: "display_content",
                    label: "Capturing primary display",
                    kind: "screen",
                    status: "running",
                    input: "display_content --screen primary",
                  },
                ],
              }
            : m,
        ),
      );
    }, 8200);

    const t3 = setTimeout(() => {
      setDemoRunning(false);
      setDemoMessages((prev) =>
        prev.map((m) =>
          m.id === aiId
            ? {
                ...m,
                isWorking: false,
                workSeconds: 10,
                content:
                  "Completed all checks on your companion device. Everything is clean and ready.",
                steps: m.steps?.map((s) =>
                  s.id === "d4"
                    ? {
                        ...s,
                        status: "done",
                        output: "Captured 1920x1080 frame successfully.",
                        imageUrl: DEMO_SCREEN_PREVIEW,
                      }
                    : { ...s, status: "done" },
                ),
              }
            : m,
        ),
      );
    }, 10500);

    demoTimersRef.current.push(t0, t1, t2, t2b, t3);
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
                workingOn={msg.workingOn}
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
