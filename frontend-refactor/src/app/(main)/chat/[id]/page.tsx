"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import ChatView from "@/components/chat/ChatView";

function ChatSessionContent() {
  const params = useParams<{ id: string }>();
  return <ChatView sessionId={params.id} />;
}

export default function ChatSessionPage() {
  return (
    <Suspense fallback={null}>
      <ChatSessionContent />
    </Suspense>
  );
}
