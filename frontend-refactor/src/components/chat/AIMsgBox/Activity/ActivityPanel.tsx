"use client";
import { useState } from "react";
import {
  Activity,
  Ban,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock3,
  LoaderCircle,
  X,
} from "lucide-react";
import type { WorkingOnStep } from "@/store/types/chatStore.types";
import type { WorkingOnDisplay } from "@/components/Types/AIMsgBoxTypes";
import TerminalBox from "../UI/TerminalBox";
import GeneralToolBox from "../UI/GeneralToolBox";
import MediaBox from "../UI/MediaBox";

type Props = {
  steps?: WorkingOnStep[];
  isWorking?: boolean;
  workSeconds?: number;
};
const durationLabel = (ms?: number) =>
  ms === undefined
    ? null
    : ms < 1000
      ? ms + "ms"
      : (ms / 1000).toFixed(1) + "s";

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

const StatusIcon = ({ status }: { status: WorkingOnStep["status"] }) => {
  const cls = "h-4 w-4 shrink-0";
  if (status === "success")
    return <Check className={cls + " text-emerald-400"} />;
  if (status === "error") return <X className={cls + " text-red-400"} />;
  if (status === "denied") return <Ban className={cls + " text-amber-400"} />;
  return <LoaderCircle className={cls + " animate-spin text-sky-300"} />;
};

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
        <div className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-xs text-zinc-400">
          {display.query || "Search activity"}
          {display.items.length > 0 && (
            <p className="mt-1 text-[11px] text-zinc-500">
              {display.items.length} results
            </p>
          )}
        </div>
      );
    default:
      return null;
  }
};

const ActivityStep = ({ step }: { step: WorkingOnStep }) => {
  const [expanded, setExpanded] = useState(false);
  const details = renderDetails(getDisplay(step));
  const hasDetails = Boolean(details);
  return (
    <div className="relative flex min-w-0 items-start gap-3 py-2">
      <div className="relative z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/[0.07] bg-[#111318]">
        <StatusIcon status={step.status} />
      </div>
      <div className="min-w-0 flex-1">
        <button
          type="button"
          disabled={!hasDetails}
          onClick={() => setExpanded((v) => !v)}
          className={
            "flex w-full min-w-0 items-center gap-2 text-left " +
            (hasDetails ? "group cursor-pointer" : "cursor-default")
          }
        >
          <span
            className={
              "min-w-0 flex-1 text-[13px] leading-5 " +
              (step.status === "running" ? "text-zinc-100" : "text-zinc-300")
            }
          >
            {step.label || step.toolName}
          </span>
          {durationLabel(step.durationMs) && (
            <span className="shrink-0 font-mono text-[10px] text-zinc-600">
              {durationLabel(step.durationMs)}
            </span>
          )}
          {hasDetails &&
            (expanded ? (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
            ))}
        </button>
        {step.status === "running" && (
          <p className="mt-0.5 text-[11px] text-sky-300/70">In progress</p>
        )}
        {expanded && hasDetails && (
          <div className="mt-2 min-w-0 border-l border-white/[0.08] pl-2">
            {details}
          </div>
        )}
      </div>
    </div>
  );
};

const ActivityPanel = ({
  steps = [],
  isWorking = false,
  workSeconds,
}: Props) => {
  if (!steps.length && !isWorking) return null;
  const completed = steps.filter((s) => s.status === "success").length;
  const failed = steps.filter(
    (s) => s.status === "error" || s.status === "denied",
  ).length;
  const count = steps.length + " activit" + (steps.length === 1 ? "y" : "ies");
  const summary = isWorking
    ? count + (steps.length ? " Â· " + completed + " completed" : "")
    : completed + " completed" + (failed ? " Â· " + failed + " failed" : "");
  const elapsed =
    !isWorking && workSeconds !== undefined
      ? workSeconds < 60
        ? workSeconds + "s"
        : Math.floor(workSeconds / 60) + "m " + (workSeconds % 60) + "s"
      : null;

  return (
    <section className="mx-3 w-full min-w-0 max-w-200 overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.025]">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-3.5 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.04]">
            {isWorking ? (
              <Activity className="h-4 w-4 text-sky-300" />
            ) : (
              <Check className="h-4 w-4 text-emerald-400" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-zinc-100">
              {isWorking ? "Nexus is working" : "Task completed"}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">{summary}</p>
          </div>
        </div>
        {elapsed && (
          <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-zinc-500">
            <Clock3 className="h-3.5 w-3.5" />
            {elapsed}
          </span>
        )}
        {isWorking && !steps.length && (
          <Circle className="h-2 w-2 shrink-0 animate-pulse fill-sky-300 text-sky-300" />
        )}
      </div>
      {steps.length > 0 && (
        <div className="relative px-3.5 py-1.5">
          {steps.length > 1 && (
            <div className="absolute bottom-5 left-[25px] top-5 w-px bg-white/[0.08]" />
          )}
          <div className="relative flex flex-col">
            {steps.map((step) => (
              <ActivityStep key={step.stepId} step={step} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
export default ActivityPanel;
