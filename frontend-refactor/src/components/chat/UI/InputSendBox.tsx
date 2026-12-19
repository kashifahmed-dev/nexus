"use client";

import React, { useEffect, useRef } from "react";
import { IconArrowUp, IconPlayerStopFilled } from "@tabler/icons-react";

export type TokenUsageSummary = {
  used: number;
  limit: number;
  remaining: number;
  resetAt?: string;
};

export type InputSendBoxProps = {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  isRunning?: boolean;
  disabled?: boolean;
  placeholder?: string;
  tokenUsage?: TokenUsageSummary | null;
  className?: string;
};

const RING_RADIUS = 8;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const InputSendBox = ({
  value,
  onChange,
  onSend,
  onStop,
  isRunning = false,
  disabled = false,
  placeholder = "Message Nexus...",
  tokenUsage = null,
  className = "",
}: InputSendBoxProps) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const canSend = value.trim().length > 0 && !disabled && !isRunning;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [value]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (canSend) onSend();
    }
  };

  const ratio =
    tokenUsage && tokenUsage.limit > 0
      ? Math.min(1, Math.max(0, tokenUsage.used / tokenUsage.limit))
      : 0;
  const pct = Math.round(ratio * 100);
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - ratio);
  const ringColorClass =
    ratio >= 0.95
      ? "text-status-offline"
      : ratio >= 0.8
        ? "text-status-sudo"
        : "text-brand-glow";

  const usageTooltip = tokenUsage
    ? `Daily tokens: ${tokenUsage.used.toLocaleString()} / ${tokenUsage.limit.toLocaleString()} (${pct}%)`
    : undefined;

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-end gap-2 rounded-2xl border border-brand-border/80 bg-brand-card/70 px-3 py-2.5 shadow-sm transition-colors duration-200 focus-within:border-brand/45 focus-within:bg-brand-card">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled || isRunning}
          placeholder={isRunning ? "Nexus is working..." : placeholder}
          aria-label="Message Nexus"
          className="block min-h-9 max-h-36 flex-1 min-w-0 resize-none bg-transparent px-1.5 py-1.5 text-sm leading-6 text-brand-glow placeholder:text-brand-glow/40 outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />

        {tokenUsage && (
          <div
            title={usageTooltip}
            aria-label={usageTooltip}
            className="group relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-border/60 bg-brand-surface/70"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 22 22"
              className="-rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="11"
                cy="11"
                r={RING_RADIUS}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                className="text-brand-glow/15"
              />
              <circle
                cx="11"
                cy="11"
                r={RING_RADIUS}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeDashoffset}
                className={`${ringColorClass} transition-[stroke-dashoffset] duration-300`}
              />
            </svg>
            <span className="pointer-events-none absolute bottom-full right-0 mb-2 hidden whitespace-nowrap rounded-lg border border-brand-border bg-brand-surface px-2.5 py-1 text-[10px] font-medium text-brand-glow shadow-lg group-hover:block">
              {tokenUsage.used.toLocaleString()} / {tokenUsage.limit.toLocaleString()} ({pct}%)
            </span>
          </div>
        )}

        {isRunning ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop execution"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-status-offline/35 bg-status-offline/10 text-status-offline transition-colors hover:border-status-offline/60 hover:bg-status-offline/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-offline/40 cursor-pointer"
          >
            <IconPlayerStopFilled size={14} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSend}
            disabled={!canSend}
            aria-label="Send message"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-base transition-all hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:cursor-not-allowed disabled:opacity-25 cursor-pointer"
          >
            <IconArrowUp size={18} stroke={2.2} />
          </button>
        )}
      </div>

      <p className="mt-2 px-1 text-center text-[11px] leading-4 text-brand-glow/40">
        AI can make mistakes. Please verify the actions you request before running them on your device.
      </p>
    </div>
  );
};

export default InputSendBox;
