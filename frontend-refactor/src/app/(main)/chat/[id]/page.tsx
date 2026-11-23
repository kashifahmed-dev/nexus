"use client";
import React from "react";
import { useParams } from "next/navigation";

export default function ChatSessionPage() {
  const params = useParams<{ id: string }>();

  return <div>Active Chat Session: {params.id}</div>;
}
