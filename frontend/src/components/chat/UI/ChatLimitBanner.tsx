"use client";

import {
  IconAlertCircle,
  IconArrowsMinimize,
  IconEdit,
  IconLoader2,
} from "@tabler/icons-react";
import { motion } from "motion/react";

export const CHAT_MESSAGE_LIMIT = 15;
export const CHAT_WARNING_THRESHOLD = 12;

interface ChatLimitBannerProps {
  messageCount: number;
  limit?: number;
  compacting: boolean;
  error?: string | null;
  onCompact: () => void;
  onNewChat: () => void;
}

export default function ChatLimitBanner({
  messageCount,
  limit = CHAT_MESSAGE_LIMIT,
  compacting,
  error,
  onCompact,
  onNewChat,
}: ChatLimitBannerProps) {
  const remaining = Math.max(0, limit - messageCount);
  const atLimit = remaining === 0;

  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={`mb-2.5 flex flex-col gap-2 rounded-2xl border px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between ${
        atLimit
          ? "border-status-sudo/35 bg-status-sudo/10 text-brand-glow"
          : "border-brand-border/50 bg-brand-surface/80 text-brand-glow/75"
      }`}
    >
      <div className="flex min-w-0 items-start gap-2 sm:items-center">
        <IconAlertCircle
          size={15}
          className={`mt-0.5 shrink-0 sm:mt-0 ${
            atLimit ? "text-status-sudo" : "text-brand-glow/55"
          }`}
        />
        <div className="min-w-0">
          <p className="font-medium text-brand-glow/90">
            {atLimit
              ? `Message limit reached (${messageCount}/${limit})`
              : `${remaining} message${remaining === 1 ? "" : "s"} left (${messageCount}/${limit})`}
          </p>
          <p className="mt-0.5 text-[11px] text-brand-glow/55">
            {atLimit
              ? "Compact this chat to save tokens and continue, or start a new chat."
              : "Compact soon to keep AI responses fast and save tokens."}
          </p>
          {error && (
            <p className="mt-1 text-[11px] text-status-offline">{error}</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onCompact}
          disabled={compacting}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand-glow/15 bg-brand-glow/[0.08] px-3 text-[11px] font-medium text-brand-glow transition hover:bg-brand-glow/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-50 cursor-pointer"
        >
          {compacting ? (
            <IconLoader2 size={13} className="animate-spin" />
          ) : (
            <IconArrowsMinimize size={13} />
          )}
          <span>{compacting ? "Compacting..." : "Compact"}</span>
        </button>

        {atLimit && (
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand-border/60 bg-brand-card px-3 text-[11px] font-medium text-brand-glow/85 transition hover:border-brand hover:text-brand-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 cursor-pointer"
          >
            <IconEdit size={13} />
            <span>New chat</span>
          </button>
        )}
      </div>
    </motion.div>
  );
}
