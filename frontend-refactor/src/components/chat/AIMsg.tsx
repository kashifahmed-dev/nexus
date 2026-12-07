"use client";

import React from "react";
import { IconChecks } from "@tabler/icons-react";
import ToolTimeline, { ExecutionStep } from "./UI/ToolTimeline";

export type { ExecutionStep };

export type AIMsgProps = {
  content: string;
  workingOn?: string;
  workSeconds?: number;
  isWorking?: boolean;
  isAborted?: boolean;
  steps?: ExecutionStep[];
};

const AIMsg = ({
  content,
  workingOn,
  workSeconds,
  isWorking = false,
  isAborted = false,
  steps = [],
}: AIMsgProps) => {
  return (
    <div className="flex justify-start w-full">
      <div className="w-full max-w-[90%] md:max-w-[78%] flex flex-col items-start gap-2.5">
        <ToolTimeline
          steps={steps}
          isWorking={isWorking}
          workingOn={workingOn}
          workSeconds={workSeconds}
        />

        {!isWorking && content && (
          <div
            className={`relative rounded-2xl rounded-tl-sm px-4 py-3 pr-8 text-sm leading-relaxed whitespace-pre-wrap border shadow-[0_8px_30px_-12px_rgba(88,28,135,0.45)] ${
              isAborted
                ? "bg-status-offline/10 border-status-offline/40 text-white/90"
                : "bg-brand-card/75 border-brand-border/45 text-white/90"
            }`}
          >
            <span>{content}</span>
            <IconChecks
              size={13}
              stroke={2}
              className="absolute right-2.5 bottom-2 text-brand-glow/70"
              aria-hidden="true"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default AIMsg;
