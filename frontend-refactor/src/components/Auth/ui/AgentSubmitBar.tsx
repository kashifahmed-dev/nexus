"use client";
import React from "react";
import { IconSend } from "@tabler/icons-react";

export type AgentSubmitBarProps = {
  prompt: string;
  loadingText?: string;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
};

export const AgentSubmitBar = ({
  prompt,
  loadingText = "Executing with Nexus...",
  loading = false,
  disabled = false,
  className = "",
}: AgentSubmitBarProps) => {
  return (
    <div className={`flex items-center gap-2 mt-4 ${className}`}>
      <input
        type="text"
        readOnly
        tabIndex={-1}
        value={loading ? loadingText : prompt}
        className="flex-1 bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-sm text-purple-200/90 outline-none select-none cursor-default"
      />
      <button
        type="submit"
        disabled={disabled || loading}
        className="p-2.5 bg-black/20 hover:bg-purple-600/30 border border-white/10 text-white rounded-lg transition flex items-center justify-center cursor-pointer disabled:opacity-50"
      >
        <IconSend size={18} className={loading ? "animate-pulse" : ""} />
      </button>
    </div>
  );
};
