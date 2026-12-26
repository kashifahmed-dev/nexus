"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bot } from "lucide-react";
import type { DashboardSession } from "./types";

const formatRelative = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "recent";
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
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
    <section aria-label="Recent sessions">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <div>
          <p className="text-[10px] font-medium tracking-[0.18em] text-brand-glow/35 uppercase">
            History
          </p>
          <h2 className="mt-1 text-base font-semibold tracking-tight text-brand-glow">
            Recent sessions
          </h2>
        </div>

        <Link
          href="/chat"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-glow/45 transition hover:text-brand-glow"
        >
          All <ArrowRight size={12} />
        </Link>
      </div>

      {sessionsLoading ? (
        <div className="space-y-2 border-t border-brand-glow/[0.07] pt-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-11 animate-pulse rounded-lg bg-brand-glow/[0.03]"
            />
          ))}
        </div>
      ) : sessionsError ? (
        <div className="border-t border-brand-glow/[0.07] py-5">
          <p className="text-xs text-status-sudo/90">{sessionsError}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 text-xs text-brand-glow/75 underline decoration-brand-glow/25 underline-offset-4 hover:text-brand-glow cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : sessions.length === 0 ? (
        <div className="flex flex-col items-start gap-2.5 border-t border-brand-glow/[0.07] py-7">
          <Bot size={18} className="text-brand-glow/40" />
          <p className="text-xs text-brand-glow/55">
            Your conversations will appear here.
          </p>
          <Link
            href="/chat"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-glow/75 hover:text-brand-glow"
          >
            Start a chat <ArrowRight size={12} />
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-brand-glow/[0.06] border-y border-brand-glow/[0.08]">
          {sessions.slice(0, 7).map((session) => (
            <button
              key={session.id}
              type="button"
              onClick={() => onOpenSession(session.id)}
              className="group flex w-full items-center gap-3 rounded-md px-1.5 py-3 text-left transition-colors hover:bg-brand-glow/[0.035] cursor-pointer"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-brand-glow/82 transition-colors group-hover:text-brand-glow">
                  {session.title || "Untitled session"}
                </span>
                <span className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-brand-glow/35 tabular-nums">
                  <span>
                    {formatRelative(session.updatedAt || session.createdAt)}
                  </span>
                  {typeof session._count?.messages === "number" && (
                    <>
                      <span>·</span>
                      <span>{session._count.messages} msgs</span>
                    </>
                  )}
                </span>
              </span>
              <ArrowUpRight
                size={14}
                className="shrink-0 text-brand-glow/20 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-glow/75"
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
