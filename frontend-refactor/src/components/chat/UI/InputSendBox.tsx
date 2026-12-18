"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  IconArrowUp,
  IconChevronDown,
  IconClipboardList,
  IconPlayerStopFilled,
  IconTerminal2,
} from "@tabler/icons-react";

const MODEL_OPTIONS = [
  "Nexus (Free, 1M)",
  "Nexus (Pro)",
  "Nexus (Ultra)",
] as const;

export type InputSendBoxProps = {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  isRunning?: boolean;
  disabled?: boolean;
  placeholder?: string;
  taskCount?: number;
  terminalCount?: number;
  selectedModel?: string;
  onSelectModel?: (model: string) => void;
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
  taskCount = 0,
  terminalCount = 0,
  selectedModel,
  onSelectModel,
  className = "",
}: InputSendBoxProps) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [internalModel, setInternalModel] = useState<string>(MODEL_OPTIONS[0]);
  const [menuOpen, setMenuOpen] = useState(false);

  const activeModel = selectedModel ?? internalModel;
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
    if (event.key === "Escape") setMenuOpen(false);
  };

  const handleModelPick = (model: string) => {
    if (onSelectModel) onSelectModel(model);
    else setInternalModel(model);
    setMenuOpen(false);
  };

  return (
    <div className={`w-full ${className}`}>
      <div className="group relative rounded-2xl border border-brand-border/80 bg-brand-card/70 transition-colors duration-200 focus-within:border-brand/45 focus-within:bg-brand-card shadow-sm">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled || isRunning}
          placeholder={isRunning ? "Nexus is working..." : placeholder}
          aria-label="Message Nexus"
          className="block w-full min-h-14 max-h-36 resize-none bg-transparent px-4 pt-4 pb-3 text-sm leading-6 text-brand-glow placeholder:text-brand-glow/40 outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />

        <div className="flex min-h-12 items-center justify-between gap-3 border-t border-brand-border/60 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-haspopup="listbox"
                className="inline-flex max-w-44 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-brand-glow/75 transition-colors hover:bg-brand-glow/[0.06] hover:text-brand-glow focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand/50"
              >
                <span className="truncate">{activeModel}</span>
                <IconChevronDown
                  size={13}
                  className={`shrink-0 transition-transform ${menuOpen ? "rotate-180" : ""}`}
                />
              </button>

              {menuOpen && (
                <div
                  role="listbox"
                  aria-label="Select model"
                  className="absolute bottom-full left-0 z-30 mb-2 w-48 overflow-hidden rounded-xl border border-brand-border bg-brand-surface p-1 shadow-xl shadow-black/30"
                >
                  {MODEL_OPTIONS.map((model) => (
                    <button
                      key={model}
                      type="button"
                      role="option"
                      aria-selected={activeModel === model}
                      onClick={() => handleModelPick(model)}
                      className={`w-full rounded-lg px-3 py-2 text-left text-xs transition-colors hover:bg-brand-glow/[0.06] ${
                        activeModel === model
                          ? "bg-brand/10 text-brand-glow"
                          : "text-brand-glow/65"
                      }`}
                    >
                      {model}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <span className="hidden h-4 w-px bg-brand-border sm:block" />

            <div className="flex items-center gap-3 text-[11px] tabular-nums text-brand-glow/45">
              <span className="inline-flex items-center gap-1" title="Queued or tracked tasks">
                <IconClipboardList size={14} stroke={1.7} />
                {taskCount}
              </span>
              <span className="inline-flex items-center gap-1" title="Active background terminals">
                <IconTerminal2 size={14} stroke={1.7} />
                {terminalCount}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden text-[10px] text-brand-glow/30 lg:inline">
              Enter to send · Shift + Enter for new line
            </span>
            {isRunning ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop execution"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-status-offline/35 bg-status-offline/10 text-status-offline transition-colors hover:border-status-offline/60 hover:bg-status-offline/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-offline/40"
              >
                <IconPlayerStopFilled size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSend}
                disabled={!canSend}
                aria-label="Send message"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-brand-base transition-all hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:cursor-not-allowed disabled:opacity-25"
              >
                <IconArrowUp size={18} stroke={2.2} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InputSendBox;