"use client";

import React from "react";
import { IconChecks, IconClock, IconX } from "@tabler/icons-react";

export type UserMsgProps = {
  content: string;
  timestamp?: string;
  status: "sending" | "success" | "error";
};

const UserMsg = ({ content, timestamp, status = "success" }: UserMsgProps) => {
  return (
    <div className="flex justify-end w-full">
      <div className="max-w-[80%] md:max-w-[68%] flex flex-col items-end gap-1.5">
        {timestamp && (
          <span className="text-[11px] text-white/55 px-1 tabular-nums">
            {timestamp}
          </span>
        )}
        <div className="relative rounded-2xl rounded-tr-sm bg-brand/30 border border-brand/45 px-4 py-2.5 pr-8 text-sm text-white whitespace-pre-wrap leading-relaxed shadow-[0_0_24px_-6px_rgba(168,85,247,0.45)]">
          <span>{content}</span>
          {status === "success" && (
            <IconChecks
              size={13}
              stroke={2}
              className="absolute right-2.5 bottom-2 text-brand-glow/75"
              aria-hidden="true"
            />
          )}
          {status === "sending" && (
            <IconClock
              size={13}
              stroke={2}
              className="absolute right-2.5 bottom-2 text-gray-500"
              aria-hidden="true"
            />
          )}
          {status === "error" && (
            <IconX
              size={13}
              stroke={2}
              className="absolute right-2.5 bottom-2 text-red-400"
              aria-hidden="true"
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default UserMsg;
