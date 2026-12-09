"use client";

import { useParams } from "next/navigation";
import ChatView from "@/components/chat/ChatView";

export default function ChatSessionPage() {
  const params = useParams<{ id: string }>();

  return <ChatView sessionId={params.id} />;
}
