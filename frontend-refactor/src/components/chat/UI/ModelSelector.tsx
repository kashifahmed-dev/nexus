"use client";

import { useEffect, useState } from "react";
import {
  IconChevronDown,
  IconClipboardList,
  IconTerminal2,
} from "@tabler/icons-react";

export const MODEL_OPTIONS = [
  "Nexus (Free, 1M)",
  "Nexus (Pro)",
  "Nexus (Ultra)",
] as const;

export type ModelSelectorProps = {
  selectedModel?: string;
  onSelectModel?: (model: string) => void;
  taskCount?: number;
  terminalCount?: number;
};

/**
 * Standalone model picker and live task/terminal counters.
 * Kept detached from InputSendBox until model routing is enabled.
 */
const ModelSelector = ({
  selectedModel,
  onSelectModel,
  taskCount = 0,
  terminalCount = 0,
}: ModelSelectorProps) => {
  const [internalModel, setInternalModel] = useState<string>(MODEL_OPTIONS[0]);
  const [menuOpen, setMenuOpen] = useState(false);

  const activeModel = selectedModel ?? internalModel;

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const handleModelPick = (model: string) => {
    if (onSelectModel) onSelectModel(model);
    else setInternalModel(model);
    setMenuOpen(false);
  };

  return (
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
        <span
          className="inline-flex items-center gap-1"
          title="Queued or tracked tasks"
        >
          <IconClipboardList size={14} stroke={1.7} />
          {taskCount}
        </span>
        <span
          className="inline-flex items-center gap-1"
          title="Active background terminals"
        >
          <IconTerminal2 size={14} stroke={1.7} />
          {terminalCount}
        </span>
      </div>
    </div>
  );
};

export default ModelSelector;
