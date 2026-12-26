"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Clock3,
  MessageSquare,
} from "lucide-react";
import type { DashboardSession } from "./types";

const dateLabel = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently active";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
};

interface DashboardSessionsSectionProps {
  sessions: DashboardSession[];
  sessionsLoading: boolean;
  sessionsError: string | null;
  onRetry: () => void;
  onOpenSession: (sessionId: string) => void;
}

export default function DashboardSessionsSection({
  sessions,
  sessionsLoading,
  sessionsError,
  onRetry,
  onOpenSession,
}: DashboardSessionsSectionProps) {
  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-brand-glow/35">
            Workspace
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-brand-glow">
            Recent sessions
          </h2>
        </div>
        <Link
          href="/chat"
          className="inline-flex items-center gap-1.5 text-xs text-brand-glow/50 transition hover:text-brand-glow"
        >
          Open chat <ArrowRight size={13} />
        </Link>
      </div>
      <div className="overflow-hidden rounded-2xl border border-brand-glow/[0.08] bg-brand-glow/[0.02]">
        {sessionsLoading ? (
          <div className="space-y-3 p-4" aria-label="Loading sessions">
            <div className="h-10 animate-pulse rounded-xl bg-brand-glow/[0.05]" />
            <div className="h-10 animate-pulse rounded-xl bg-brand-glow/[0.05]" />
            <div className="h-10 animate-pulse rounded-xl bg-brand-glow/[0.05]" />
          </div>
        ) : sessionsError ? (
          <div className="p-5">
            <p className="text-sm text-status-sudo/90">
              Sessions could not be loaded
            </p>
            <p className="mt-1 text-xs leading-5 text-brand-glow/40">
              {sessionsError}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 text-xs text-brand-glow/75 underline decoration-white/20 underline-offset-4 hover:text-brand-glow"
            >
              Try again
            </button>
          </div>
        ) : sessions.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center px-5 text-center">
            <div className="flex size-10 items-center justify-center rounded-xl border border-brand-glow/10 text-brand-glow/50">
              <Bot size={18} />
            </div>
            <p className="mt-3 text-sm font-medium text-brand-glow/80">
              No sessions yet
            </p>
            <p className="mt-1 text-xs text-brand-glow/40">
              Start a chat and your conversations will show up here.
            </p>
            <Link
              href="/chat"
              className="mt-3 inline-flex items-center gap-1.5 text-xs text-brand-glow/70 hover:text-brand-glow"
            >
              Start a chat <ArrowRight size={13} />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {sessions.slice(0, 6).map((session) => (
              <button
                key={session.id}
                type="button"
                onClick={() => onOpenSession(session.id)}
                className="group flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-brand-glow/[0.04]"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.035] text-brand-glow/45">
                  <MessageSquare size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-brand-glow/80 group-hover:text-brand-glow">
                    {session.title || "Untitled session"}
                  </span>
                  <span className="mt-1 flex items-center gap-1 text-[10px] text-brand-glow/35">
                    <Clock3 size={11} />{" "}
                    {dateLabel(session.updatedAt || session.createdAt)}
                  </span>
                </span>
                <ArrowUpRight
                  size={15}
                  className="shrink-0 text-brand-glow/25 transition group-hover:text-brand-glow/75"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
