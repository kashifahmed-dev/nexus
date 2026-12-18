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
        className="flex-1 bg-brand/10 border border-brand/45 rounded-xl px-3.5 py-2.5 text-sm text-brand-glow/90 outline-none select-none cursor-default"
      />
      <button
        type="submit"
        disabled={disabled || loading}
        aria-label={prompt}
        className="size-11 shrink-0 bg-brand hover:bg-brand-hover border border-brand-glow/40 text-brand-base rounded-xl shadow-[0_0_16px_-5px_rgba(255,255,255,0.18)] transition flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <IconSend size={18} className={loading ? "animate-pulse" : ""} />
      </button>
    </div>
  );
};
