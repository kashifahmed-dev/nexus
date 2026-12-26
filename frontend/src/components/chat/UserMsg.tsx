"use client";

import { IconChecks, IconClock, IconX } from "@tabler/icons-react";
import type { ReactNode } from "react";
import FadeIn from "@/components/ui/FadeIn";

export type UserMsgProps = {
  content: string;
  timestamp?: string;
  status: "sending" | "success" | "error";
};

const statusConfig: Record<
  UserMsgProps["status"],
  { label: string; icon: ReactNode; className: string }
> = {
  sending: {
    label: "Sending",
    icon: <IconClock size={12} stroke={1.8} />,
    className: "text-brand-glow/50",
  },
  success: {
    label: "Sent",
    icon: <IconChecks size={13} stroke={1.8} />,
    className: "text-sky-300/70",
  },
  error: {
    label: "Not sent",
    icon: <IconX size={13} stroke={1.8} />,
    className: "text-status-offline",
  },
};

const UserMsg = ({
  content,
  timestamp,
  status = "success",
}: UserMsgProps) => {
  const delivery = statusConfig[status];

  return (
    <FadeIn y={6} className="flex w-full justify-end">
      <article className="flex max-w-[88%] flex-col items-end gap-1.5 sm:max-w-[76%] md:max-w-[68%]">
        <div className="rounded-2xl rounded-br-md border border-brand-glow/[0.09] bg-brand-card px-4 py-3 text-[14px] leading-[1.7] text-brand-glow/95 sm:px-4">
          <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
            {content}
          </p>
        </div>

        <div className="flex items-center gap-2 px-1 text-[10px] leading-4 text-brand-glow/40">
          {timestamp && <time className="tabular-nums">{timestamp}</time>}
          <span
            className={`inline-flex items-center gap-1 ${delivery.className}`}
            role="status"
            aria-label={delivery.label}
          >
            {delivery.icon}
            {status === "error" ? delivery.label : null}
          </span>
        </div>
      </article>
    </FadeIn>
  );
};

export default UserMsg;
