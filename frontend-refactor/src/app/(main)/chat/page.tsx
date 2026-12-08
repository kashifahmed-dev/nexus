"use client";

import { useEffect, useRef, useState } from "react";
import UserMsg from "@/components/chat/UserMsg";
import AIMsgBox from "@/components/chat/AIMsgBox/AIMsgBox";
import InputSendBox from "@/components/chat/UI/InputSendBox";
import { wsService } from "@/services/websocket/ws.service";
import { useDeviceStore } from "@/store/device.store";

type SimpleMessage = {
  id: string | number;
  role: "user" | "assistant";
  content: string;
};

const testMessages: SimpleMessage[] = [
  { content: "hello from user", id: 1, role: "user" },
  { content: "hello from assistant", id: 2, role: "assistant" },
  { content: "who are you", id: 3, role: "user" },
  {
    content:
      "I am Nexus , your personal Desktop Asistant what can i do for you.",
    id: 4,
    role: "assistant",
  },
];
export default function ChatPage() {
  const [messages, setMessages] = useState<SimpleMessage[]>(testMessages ?? []);
  const [input, setInput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const devices = useDeviceStore((s) => s.devices);
  const activeDeviceId = devices.find((d) => d.isOnline)?.id ?? devices[0]?.id;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const offDone = wsService.on("ai_done", (payload) => {
      setSessionId(payload.sessionId || undefined);
      setIsRunning(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: payload.reply,
        },
      ]);
    });

    return () => {
      offDone();
    };
  }, []);

  const handleSend = () => {
    const content = input.trim();
    if (!content || isRunning) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", content },
    ]);
    setInput("");
    setIsRunning(true);

    wsService.send({
      type: "chat_send",
      content,
      deviceId: activeDeviceId,
      sessionId,
    });
  };

  return (
    <main className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto flex flex-col gap-6">
          {messages.map((msg) =>
            msg.role === "user" ? (
              <UserMsg key={msg.id} content={msg.content} />
            ) : (
              <AIMsgBox key={msg.id} textMsg={msg.content} />
            ),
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
            isRunning={isRunning}
          />
        </div>
      </div>
    </main>
  );
}
