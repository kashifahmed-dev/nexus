"use client";

import React, { useMemo, useState } from "react";
import {
  IconApps,
  IconBrain,
  IconChevronDown,
  IconChevronRight,
  IconCpu,
  IconFileText,
  IconKeyboard,
  IconListCheck,
  IconPhoto,
  IconPlayerStop,
  IconRocket,
  IconTerminal2,
  IconTool,
  IconWorldSearch,
} from "@tabler/icons-react";

export type BackendToolName =
  | "terminal"
  | "search"
  | "launch_app"
  | "display_content"
  | "search_app"
  | "system_info"
  | "task_list"
  | "task_log"
  | "task_kill"
  | "task_input";

export type ExecutionStep = {
  id: string;
  label: string;
  toolName?: BackendToolName | string;
  kind?: "thought" | "terminal" | "screen" | "finalize" | "tool";
  status?: "running" | "done" | "error";
  durationSeconds?: number;
  input?: string;
  output?: string;
  imageUrl?: string;
};

export type ToolTimelineProps = {
  steps: ExecutionStep[];
  isWorking?: boolean;
  workingOn?: string;
  workSeconds?: number;
};

const TOOL_META: Record<string, { label: string; icon: React.ReactNode }> = {
  terminal: { label: "Shell", icon: <IconTerminal2 size={14} stroke={1.8} /> },
  search: { label: "Search", icon: <IconWorldSearch size={14} stroke={1.8} /> },
  launch_app: { label: "Launch", icon: <IconRocket size={14} stroke={1.8} /> },
  display_content: {
    label: "Screen",
    icon: <IconPhoto size={14} stroke={1.8} />,
  },
  search_app: { label: "Apps", icon: <IconApps size={14} stroke={1.8} /> },
  system_info: { label: "System", icon: <IconCpu size={14} stroke={1.8} /> },
  task_list: { label: "Tasks", icon: <IconListCheck size={14} stroke={1.8} /> },
  task_log: { label: "Logs", icon: <IconFileText size={14} stroke={1.8} /> },
  task_kill: { label: "Kill", icon: <IconPlayerStop size={14} stroke={1.8} /> },
  task_input: { label: "Input", icon: <IconKeyboard size={14} stroke={1.8} /> },
  thought: { label: "Thought", icon: <IconBrain size={14} stroke={1.8} /> },
};

function getToolMeta(step: ExecutionStep) {
  if (step.toolName && TOOL_META[step.toolName]) {
    return TOOL_META[step.toolName];
  }
  if (step.kind === "thought") return TOOL_META.thought;
  if (step.kind === "terminal") return TOOL_META.terminal;
  if (step.kind === "screen") return TOOL_META.display_content;
  return {
    label: step.toolName || "Tool",
    icon: <IconTool size={14} stroke={1.8} />,
  };
}

const ToolStepItem = ({ step }: { step: ExecutionStep }) => {
  const [expanded, setExpanded] = useState(false);
  const hasDetails = Boolean(step.input || step.output || step.imageUrl);
  const isRunning = step.status === "running";
  const meta = getToolMeta(step);

  if (step.kind === "thought" && !hasDetails) {
    return (
      <div
        className="flex items-center gap-2 text-xs text-white/65"
        title="Reasoning"
      >
        <span className="text-brand-glow/75 shrink-0">{meta.icon}</span>
        <span>{step.label || "Thought"}</span>
        {typeof step.durationSeconds === "number" && (
          <span className="text-white/45 tabular-nums">
            {step.durationSeconds}s
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 w-full">
      <button
        type="button"
        onClick={() => hasDetails && setExpanded((prev) => !prev)}
        disabled={!hasDetails}
        aria-expanded={hasDetails ? expanded : undefined}
        title={meta.label}
        className={`flex items-center gap-2 text-left text-xs w-full min-w-0 ${
          hasDetails ? "cursor-pointer group" : "cursor-default"
        }`}
      >
        <span
          className={`shrink-0 p-1 rounded-md border ${
            isRunning
              ? "bg-brand/20 border-brand/50 text-brand-glow animate-pulse animation-duration-[2.4s]"
              : "bg-brand-card/80 border-brand-border/45 text-white/75 group-hover:text-white group-hover:border-brand/50"
          }`}
        >
          {meta.icon}
        </span>

        <span
          className={`text-xs truncate ${
            isRunning
              ? "text-white/95 font-medium"
              : "text-white/75 group-hover:text-white"
          }`}
        >
          {step.label || meta.label}
        </span>

        {hasDetails &&
          (expanded ? (
            <IconChevronDown
              size={13}
              className="text-white/50 group-hover:text-white/80 shrink-0"
            />
          ) : (
            <IconChevronRight
              size={13}
              className="text-white/50 group-hover:text-white/80 shrink-0"
            />
          ))}
      </button>

      {hasDetails &&
        expanded &&
        (step.imageUrl ? (
          <div className="w-full rounded-xl bg-brand-base/90 border border-brand-border/50 overflow-hidden shadow-lg shadow-black/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={step.imageUrl}
              alt={step.label}
              className="w-full h-auto max-h-110 object-contain block"
            />
          </div>
        ) : (
          <div className="w-full rounded-xl bg-brand-base/90 border border-brand-border/50 overflow-hidden shadow-lg shadow-black/40">
            {step.input && (
              <pre className="px-3.5 py-2.5 font-mono text-xs text-white/90 whitespace-pre-wrap break-all leading-relaxed">
                {step.input}
              </pre>
            )}

            {step.output && (
              <pre
                className={`px-3.5 py-2.5 font-mono text-xs text-white/65 whitespace-pre-wrap break-words leading-relaxed max-h-60 overflow-y-auto bg-black/30 ${
                  step.input ? "border-t border-white/[0.07]" : ""
                }`}
              >
                {step.output}
              </pre>
            )}
          </div>
        ))}
    </div>
  );
};

const ToolTimeline = ({
  steps,
  isWorking = false,
  // workingOn,
  workSeconds,
}: ToolTimelineProps) => {
  const [open, setOpen] = useState(false);

  const uniqueMetas = useMemo(() => {
    const toolSteps = steps.filter((s) => s.kind !== "thought");
    const byKey = new Map<
      string,
      {
        key: string;
        label: string;
        icon: React.ReactNode;
        running: boolean;
        count: number;
      }
    >();

    for (const s of toolSteps) {
      const meta = getToolMeta(s);
      const key = s.toolName || meta.label;
      const running = s.status === "running";
      const existing = byKey.get(key);
      if (existing) {
        existing.count += 1;
        if (running) existing.running = true;
      } else {
        byKey.set(key, {
          key,
          label: meta.label,
          icon: meta.icon,
          running,
          count: 1,
        });
      }
    }

    return Array.from(byKey.values());
  }, [steps]);

  if (isWorking) {
    if (steps.length === 0) {
      return (
        <div className="w-full flex items-center gap-2 px-1 text-xs text-white/90">
          <span className="p-1 rounded-md bg-brand/20 border border-brand/45 text-brand-glow animate-pulse [animation-duration:2.4s] shrink-0">
            <IconBrain size={14} stroke={1.8} />
          </span>
          <span className="font-medium tracking-wide">Thinking...</span>
        </div>
      );
    }

    return (
      <div className="w-full flex flex-col gap-2 px-1">
        {steps.map((step) => (
          <ToolStepItem key={step.id} step={step} />
        ))}
      </div>
    );
  }

  if (steps.length === 0) {
    return typeof workSeconds === "number" && workSeconds > 0 ? (
      <span className="text-xs text-white/60 px-1 tabular-nums">
        Worked for {workSeconds}s
      </span>
    ) : null;
  }

  const label =
    typeof workSeconds === "number" && workSeconds > 0
      ? `Worked for ${workSeconds}s`
      : `Used ${steps.filter((s) => s.kind !== "thought").length || steps.length} tools`;

  return (
    <div className="w-full flex flex-col gap-2.5 px-1">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex items-center gap-2 text-xs text-white/65 hover:text-white transition-colors self-start cursor-pointer"
      >
        <span className="font-medium text-white/75 tabular-nums">{label}</span>

        {uniqueMetas.length > 0 && (
          <span className="flex items-center gap-1.5">
            {uniqueMetas.map((m) => (
              <span
                key={m.key}
                title={m.count > 1 ? `${m.label} ×${m.count}` : m.label}
                aria-label={
                  m.count > 1 ? `${m.label} ${m.count} times` : m.label
                }
                className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md bg-brand-card/75 border border-brand-border/40 text-brand-glow/85"
              >
                {m.icon}
                {m.count > 1 && (
                  <span className="text-[11px] font-medium leading-none tabular-nums text-white/80">
                    ×{m.count}
                  </span>
                )}
              </span>
            ))}
          </span>
        )}

        {open ? (
          <IconChevronDown size={13} className="text-white/55" />
        ) : (
          <IconChevronRight size={13} className="text-white/55" />
        )}
      </button>

      {open && (
        <div className="ml-1.5 pl-4 border-l border-brand-border/45 flex flex-col gap-3 w-full">
          {steps.map((step) => (
            <ToolStepItem key={step.id} step={step} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ToolTimeline;
