"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Clock3,
  LoaderCircle,
} from "lucide-react";
import type { WorkingOnStep } from "@/store/types/chatStore.types";
import type { WorkingOnDisplay } from "@/components/Types/AIMsgBoxTypes";
import TerminalBox from "../UI/TerminalBox";
import GeneralToolBox from "../UI/GeneralToolBox";
import MediaBox from "../UI/MediaBox";
import { motion, AnimatePresence } from "motion/react";
import ShinyText from "@/components/ShinyText";
import { formatToolName, getToolMetaByName } from "../../UI/toolMeta";

type Props = {
  steps?: WorkingOnStep[];
  isWorking?: boolean;
  workSeconds?: number;
};

const durationLabel = (ms?: number) => {
  if (ms === undefined) return null;
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
};

const getDisplay = (step: WorkingOnStep): WorkingOnDisplay | undefined => {
  if (step.display) {
    if (step.display.kind === "tool") {
      return {
        ...step.display,
        summary: step.label || step.display.summary,
        output:
          step.display.summary && step.display.summary !== step.label
            ? step.display.summary
            : undefined,
      };
    }
    return step.display;
  }

  if (step.status === "running") return undefined;
  return { kind: "tool", toolName: step.toolName, summary: step.label };
};

const statusText = {
  running: "Running",
  success: "Completed",
  error: "Failed",
  denied: "Blocked",
} satisfies Record<WorkingOnStep["status"], string>;

const renderDetails = (display?: WorkingOnDisplay) => {
  if (!display || display.kind === "think") return null;

  switch (display.kind) {
    case "terminal":
      return <TerminalBox data={display} />;
    case "media":
      return <MediaBox data={display} />;
    case "tool":
      return Object.keys(display.details ?? {}).length > 0 ||
        Boolean(display.output) ? (
        <GeneralToolBox data={display} />
      ) : null;
    case "sources":
      return (
        <div className="space-y-1 py-1">
          <p className="break-words text-xs leading-5 text-brand-glow/75">
            {display.query || "Search activity"}
          </p>
          {display.items.length > 0 && (
            <p className="text-[11px] text-brand-glow/50">
              {display.items.length} sources found
            </p>
          )}
        </div>
      );
    default:
      return null;
  }
};

const ActivityStep = ({
  step,
  isLast,
}: {
  step: WorkingOnStep;
  isLast: boolean;
}) => {
  const [expanded, setExpanded] = useState(false);
  const display = getDisplay(step);
  const details = renderDetails(display);
  const hasDetails = Boolean(details);
  const isRunning = step.status === "running";
  const toolMeta = getToolMetaByName(step.toolName, display?.kind);

  return (
    <div className="relative flex gap-2.5">
      <div className="relative flex w-7 shrink-0 flex-col items-center">
        {!isLast && (
          <span className="absolute bottom-0 top-7 w-px bg-brand-glow/[0.10]" />
        )}
        <span
          title={toolMeta.label}
          className={`relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
            isRunning
              ? "border-brand/50 bg-brand/15 text-brand-glow animate-pulse"
              : step.status === "error"
                ? "border-status-offline/35 bg-status-offline/10 text-status-offline"
                : step.status === "denied"
                  ? "border-status-sudo/35 bg-status-sudo/10 text-status-sudo"
                  : "border-brand-border/45 bg-brand-card/80 text-brand-glow/75"
          }`}
        >
          {toolMeta.icon}
        </span>
      </div>

      <div className="mb-3 min-w-0 flex-1 pb-0.5">
        <button
          type="button"
          disabled={!hasDetails}
          aria-expanded={hasDetails ? expanded : undefined}
          onClick={() => setExpanded((value) => !value)}
          className={`group flex max-w-full min-w-0 items-start gap-2 text-left ${
            hasDetails ? "cursor-pointer" : "cursor-default"
          }`}
        >
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span
                className={`truncate text-[13px] leading-5 ${
                  isRunning
                    ? "font-medium text-brand-glow/95"
                    : "font-medium text-brand-glow/80 group-hover:text-brand-glow"
                }`}
              >
                {isRunning ? (
                  <ShinyText
                    text={step.label || formatToolName(step.toolName)}
                    color="#737373"
                    shineColor="#ffffff"
                    speed={2}
                    delay={1}
                  />
                ) : (
                  step.label || formatToolName(step.toolName)
                )}
              </span>

              <span
                className={`shrink-0 text-[10px] font-medium ${
                  step.status === "running"
                    ? "text-brand-glow/80"
                    : step.status === "success"
                      ? "text-status-online/85"
                      : step.status === "error"
                        ? "text-status-offline"
                        : "text-status-sudo"
                }`}
              >
                {statusText[step.status]}
              </span>

              {durationLabel(step.durationMs) && (
                <span className="shrink-0 font-mono text-[10px] text-brand-glow/40">
                  {durationLabel(step.durationMs)}
                </span>
              )}

              {hasDetails && (
                <span className="shrink-0 text-brand-glow/40 transition-colors group-hover:text-brand-glow/75">
                  {expanded ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                </span>
              )}
            </span>

            <span className="mt-0.5 block truncate text-[11px] leading-4 text-brand-glow/45">
              {toolMeta.label}
            </span>
          </span>
        </button>

        <AnimatePresence initial={false}>
          {expanded && hasDetails && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-3 min-w-0 border-l border-brand-glow/[0.10] pl-3">
                {details}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const formatElapsed = (seconds: number) =>
  seconds < 60
    ? `${seconds}s`
    : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;

const ActivityPanel = ({
  steps = [],
  isWorking = false,
  workSeconds,
}: Props) => {
  if (!steps.length && !isWorking) return null;

  const completed = steps.filter((step) => step.status === "success").length;
  const failed = steps.filter(
    (step) => step.status === "error" || step.status === "denied",
  ).length;
  const running = steps.filter((step) => step.status === "running").length;
  const elapsed =
    !isWorking && workSeconds !== undefined ? formatElapsed(workSeconds) : null;

  return (
    <section
      aria-label="Nexus activity"
      aria-busy={isWorking}
      className="mx-3 w-full min-w-0 max-w-[800px] py-1"
    >
      <header className="mb-3 flex items-center justify-between gap-3 border-b border-brand-glow/[0.07] pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
              isWorking
                ? "animate-pulse bg-brand-glow "
                : failed > 0
                  ? "bg-status-offline"
                  : "bg-status-online"
            }`}
          />
          <p className="truncate text-[12px] font-medium text-brand-glow/90">
            {isWorking ? "Nexus is working" : "Activity"}
          </p>
          <span className="text-[11px] text-brand-glow/40">
            {steps.length} steps
          </span>
          {failed > 0 && (
            <span className="text-[11px] text-status-offline/90">
              {failed} need attention
            </span>
          )}
          {!isWorking && completed > 0 && (
            <span className="text-[11px] text-brand-glow/40">
              {completed} completed
            </span>
          )}
          {running > 0 && !isWorking && (
            <span className="text-[11px] text-brand-glow/80">
              {running} running
            </span>
          )}
        </div>

        {elapsed && (
          <span className="flex shrink-0 items-center gap-1.5 text-[10px] text-brand-glow/50">
            <Clock3 className="h-3 w-3" />
            {elapsed}
          </span>
        )}
      </header>

      {steps.length > 0 ? (
        <div className="pl-0.5">
          {steps.map((step, index) => (
            <ActivityStep
              key={step.stepId}
              step={step}
              isLast={index === steps.length - 1}
            />
          ))}
        </div>
      ) : (
        <div
          role="status"
          className="flex items-center gap-2 py-2 text-xs text-brand-glow/65"
        >
          <LoaderCircle className="h-3.5 w-3.5 animate-spin text-brand-glow/80" />
          Preparing the next step...
        </div>
      )}
    </section>
  );
};

export default ActivityPanel;
