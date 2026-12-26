"use client";

import Link from "next/link";
import { ArrowUpRight, Plus, RefreshCw } from "lucide-react";

interface DashboardHeroProps {
  greetingName: string;
  totalDevices: number;
  onlineDevices: number;
  refreshing: boolean;
  onRefresh: () => void;
  onPairDevice: () => void;
}

export default function DashboardHero({
  greetingName,
  totalDevices,
  onlineDevices,
  refreshing,
  onRefresh,
  onPairDevice,
}: DashboardHeroProps) {
  const hasOnline = onlineDevices > 0;

  return (
    <header className="flex flex-col justify-between gap-6 border-b border-brand-glow/[0.08] pb-7 sm:flex-row sm:items-end">
      <div className="min-w-0">
        <div className="mb-3 flex items-center gap-2.5 text-[11px] font-medium tracking-[0.16em] text-brand-glow/45 uppercase">
          <span className="relative flex h-2 w-2">
            {hasOnline && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-status-online opacity-60" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                hasOnline ? "bg-status-online" : "bg-brand-glow/25"
              }`}
            />
          </span>
          <span className="tabular-nums">
            {totalDevices === 0
              ? "No devices paired"
              : `${onlineDevices} of ${totalDevices} online`}
          </span>
        </div>

        <h1 className="text-[clamp(1.9rem,3.4vw,2.65rem)] leading-[1.06] font-semibold tracking-[-0.045em] text-brand-glow">
          {greetingName}
        </h1>
        <p className="mt-2 max-w-md text-[13px] leading-relaxed text-brand-glow/48">
          Command deck for your paired workstations, tool runs, and recent AI
          sessions.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Refresh dashboard"
          title="Refresh data"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-brand-glow/[0.1] text-brand-glow/55 transition hover:border-brand-glow/25 hover:text-brand-glow disabled:opacity-40 cursor-pointer"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
        </button>

        <Link
          href="/chat"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-brand-glow/[0.12] px-3.5 text-xs font-medium text-brand-glow/80 transition hover:border-brand-glow/30 hover:bg-brand-glow/[0.04] hover:text-brand-glow"
        >
          <span>Open Chat</span>
          <ArrowUpRight size={13} className="text-brand-glow/45" />
        </Link>

        <button
          type="button"
          onClick={onPairDevice}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-glow px-3.5 text-xs font-semibold text-brand-base transition hover:bg-brand-glow/85 cursor-pointer"
        >
          <Plus size={14} strokeWidth={2.2} />
          <span>Add Device</span>
        </button>
      </div>
    </header>
  );
}
