"use client";

import {
  IconCheck,
  IconCopy,
  IconPlugConnected,
  IconSparkles,
} from "@tabler/icons-react";
import type { CopiedType } from "./types";

const CHATGPT_STEPS = [
  {
    step: "Open ChatGPT",
    detail: "Launch ChatGPT and navigate to the Plugins section.",
  },
  {
    step: "Add custom MCP",
    detail: "Click the option to add a custom MCP server.",
  },
  {
    step: "Configure details",
    detail:
      "Enter a name (e.g., Nexus), paste your Universal MCP URL from above, and select No Auth.",
  },
  {
    step: "Create plugin",
    detail:
      "Click Create Plugin to finalize and connect your paired PCs.",
  },
] as const;

interface McpSetupGuidesProps {
  hasToken: boolean;
  copiedType: CopiedType;
  displayPrompt: string;
  toCopyPrompt: string;
  onCopy: (text: string, kind: "url" | "config" | "prompt") => void;
}

export default function McpSetupGuides({
  hasToken,
  copiedType,
  displayPrompt,
  toCopyPrompt,
  onCopy,
}: McpSetupGuidesProps) {
  return (
    <section className="grid gap-4 md:grid-cols-2">
      <div className="rounded-2xl border border-brand-border/40 bg-brand-surface/70 p-5 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-2">
          <IconPlugConnected
            className="h-4 w-4 shrink-0 text-brand-hover"
            stroke={1.8}
          />
          <h2 className="text-sm font-semibold text-brand-glow">
            Connect with ChatGPT
          </h2>
        </div>

        <ol className="space-y-2.5 text-xs leading-relaxed text-brand-glow/75">
          {CHATGPT_STEPS.map((item, idx) => (
            <li key={item.step} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-brand/40 bg-brand/15 font-mono text-[10px] font-semibold text-brand-glow">
                {idx + 1}
              </span>
              <span>
                <span className="font-semibold text-brand-glow">
                  {item.step}:
                </span>{" "}
                {item.detail}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-2xl border border-brand-border/40 bg-brand-surface/70 p-5 backdrop-blur-xl flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <IconSparkles
                className="h-4 w-4 shrink-0 text-brand-hover"
                stroke={1.8}
              />
              <h2 className="text-sm font-semibold text-brand-glow">
                Connect with Coding Agents
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onCopy(toCopyPrompt, "prompt")}
              disabled={!hasToken}
              title="Copy setup prompt"
              aria-label="Copy setup prompt"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-brand-border/50 bg-brand-card px-2.5 py-1.5 text-[11px] font-semibold text-brand-glow transition hover:border-brand/50 hover:bg-brand-overlay active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {copiedType === "prompt" ? (
                <>
                  <IconCheck className="h-3.5 w-3.5 shrink-0 text-status-online" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <IconCopy className="h-3.5 w-3.5 shrink-0" />
                  <span>Copy Prompt</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs leading-relaxed text-brand-glow/65">
            Using VS Code, Cursor, Antigravity, or another coding agent? Paste
            this prompt directly into the agent chat to configure and verify
            Nexus automatically.
          </p>

          <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-xl border border-brand-border/30 bg-brand-base/75 p-3.5 font-mono text-[11px] leading-relaxed text-brand-glow/85">
            {displayPrompt}
          </pre>
        </div>
      </div>
    </section>
  );
}
