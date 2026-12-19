"use client";

import React, { useEffect, useRef } from "react";
import { IconArrowUp, IconPlayerStopFilled } from "@tabler/icons-react";

export type InputSendBoxProps = {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  isRunning?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
};

const InputSendBox = ({
  value,
  onChange,
  onSend,
  onStop,
  isRunning = false,
  disabled = false,
  placeholder = "Message Nexus...",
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
