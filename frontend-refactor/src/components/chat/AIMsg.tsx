"use client";

import React, { useState } from "react";
import {
  IconChecks,
  IconChevronDown,
  IconChevronUp,
  IconPhoto,
  IconTerminal2,
  IconTool,
  IconWand,
} from "@tabler/icons-react";

export type ExecutionStep = {
  id: string;
  label: string;
  kind?: "terminal" | "screen" | "finalize" | "tool";
  status?: "running" | "done" | "error";
};

export type AIMsgProps = {
  content: string;
  workSeconds?: number;
  isWorking?: boolean;
  isAborted?: boolean;
  steps?: ExecutionStep[];
};

const StepIcon = ({ kind }: { kind?: ExecutionStep["kind"] }) => {
  switch (kind) {
    case "terminal":
      return <IconTerminal2 size={14} stroke={1.8} />;
    case "screen":
      return <IconPhoto size={14} stroke={1.8} />;
    case "finalize":
      return <IconWand size={14} stroke={1.8} />;
    default:
      return <IconTool size={14} stroke={1.8} />;
  }
};

const AIMsg = ({
  content,
  workSeconds,
  isWorking = false,
  isAborted = false,
  steps = [],
}: AIMsgProps) => {
  const [toolsExpanded, setToolsExpanded] = useState(false);

  return (
    <div className="flex justify-start w-full">
      <div className="max-w-[85%] md:max-w-[74%] flex flex-col items-start gap-2">
        {!isWorking && typeof workSeconds === "number" && workSeconds > 0 && (
          <span className="text-xs text-white/60 px-1 tabular-nums">
            Worked for {workSeconds}s
          </span>
        )}

        {content && (
          <div
            className={`relative rounded-2xl rounded-tl-sm px-4 py-3 pr-8 text-sm leading-relaxed whitespace-pre-wrap border shadow-[0_8px_30px_-12px_rgba(88,28,135,0.45)] ${
              isAborted
                ? "bg-status-offline/10 border-status-offline/40 text-white/90"
                : "bg-brand-card/75 border-brand-border/45 text-white/90"
            }`}
          >
            <span>{content}</span>
            {!isWorking && (
              <IconChecks
                size={13}
                stroke={2}
                className="absolute right-2.5 bottom-2 text-brand-glow/70"
                aria-hidden="true"
              />
            )}
          </div>
        )}

        {isWorking && steps.length > 0 && (
          <div className="flex flex-col gap-1.5 px-1 pt-0.5">
            {steps.map((step) => {
              const active = step.status === "running";
              return (
                <div
                  key={step.id}
                  className={`flex items-center gap-2 text-xs ${
                    active
                      ? "text-white/85 animate-pulse"
                      : "text-white/55"
                  }`}
                >
                  <span className={active ? "text-brand-glow" : "text-white/50"}>
                    <StepIcon kind={step.kind} />
                  </span>
                  <span>{step.label}</span>
                </div>
              );
            })}
          </div>
        )}

        {!isWorking && steps.length > 0 && (
          <div className="flex flex-col items-start gap-1.5 px-1">
            <button
              type="button"
              onClick={() => setToolsExpanded((prev) => !prev)}
              aria-expanded={toolsExpanded}
              className="flex items-center gap-1.5 text-xs text-white/60 hover:text-white/90 transition-colors cursor-pointer py-1"
            >
              <IconTool size={13} stroke={1.8} />
              <span className="tabular-nums">
                {steps.length} {steps.length === 1 ? "Tool" : "Tools"} Used
              </span>
              {toolsExpanded ? (
                <IconChevronUp size={13} />
              ) : (
                <IconChevronDown size={13} />
              )}
            </button>

            {toolsExpanded && (
              <div className="flex flex-col gap-1.5 pl-2 border-l border-brand-border/40">
                {steps.map((step) => (
                  <div
                    key={step.id}
                    className="flex items-center gap-2 text-xs text-white/60"
                  >
                    <StepIcon kind={step.kind} />
                    <span>{step.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AIMsg;
