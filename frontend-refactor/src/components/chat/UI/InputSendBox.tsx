"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  IconArrowUp,
  IconChevronUp,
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
  placeholder = "Input your task prompt...",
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

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [value]);

  const canSend = value.trim().length > 0 && !disabled && !isRunning;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) onSend();
    }
  };

  const handleModelPick = (model: string) => {
    if (onSelectModel) {
      onSelectModel(model);
    } else {
      setInternalModel(model);
    }
    setMenuOpen(false);
  };

  return (
    <div className={`w-full flex flex-col gap-2 ${className}`}>
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-3 text-xs text-white/60 tabular-nums">
          <span
            className="flex items-center gap-1"
            title="Queued or tracked tasks"
          >
            <IconClipboardList size={15} stroke={1.7} />
            <span>{taskCount}</span>
          </span>
          <span
            className="flex items-center gap-1"
            title="Active background terminals"
          >
            <IconTerminal2 size={15} stroke={1.7} />
            <span>{terminalCount}</span>
          </span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            className="flex items-center gap-1 text-xs font-medium text-white/85 hover:text-white transition-colors cursor-pointer py-1 px-1.5 rounded-lg hover:bg-white/[0.05]"
          >
            <span>{activeModel}</span>
            <IconChevronUp
              size={14}
              className={`transition-transform ${menuOpen ? "rotate-180" : ""}`}
            />
          </button>

          {menuOpen && (
            <div className="absolute right-0 bottom-full mb-2 w-44 rounded-xl bg-brand-surface border border-brand-border/60 shadow-xl shadow-black/60 p-1 z-30">
              {MODEL_OPTIONS.map((model) => (
                <button
                  key={model}
                  type="button"
                  onClick={() => handleModelPick(model)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                    activeModel === model
                      ? "bg-brand/25 text-white font-medium"
                      : "text-white/70 hover:text-white hover:bg-white/[0.06]"
                  }`}
                >
                  {model}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="w-full rounded-full bg-brand-card/85 border border-brand-border/65 focus-within:border-brand transition-colors shadow-[0_0_32px_-8px_rgba(168,85,247,0.35)] pl-5 pr-2 py-2 flex items-center gap-3">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled || isRunning}
          placeholder={isRunning ? "Working on it ...." : placeholder}
          className="flex-1 resize-none bg-transparent text-sm text-white placeholder:text-white/45 outline-none max-h-32 py-1 leading-snug disabled:opacity-75"
        />

        {isRunning ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop execution"
            className="shrink-0 w-9 h-9 rounded-full bg-white/10 hover:bg-status-offline/25 border border-white/25 hover:border-status-offline/50 text-white transition-colors cursor-pointer flex items-center justify-center"
          >
            <IconPlayerStopFilled size={14} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSend}
            disabled={!canSend}
            aria-label="Send message"
            className="shrink-0 w-9 h-9 rounded-full bg-brand/20 hover:bg-brand/35 border border-brand-glow/55 text-white transition-colors cursor-pointer flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <IconArrowUp size={17} stroke={2} />
          </button>
        )}
      </div>
    </div>
  );
};

export default InputSendBox;
