"use client";

import type { DashboardAnalyticsData } from "./types";

interface DashboardStatsProps {
  totalDevices: number;
  readyDevices: number;
  sessionsCount: number;
  sessionsLoading: boolean;
  analytics: DashboardAnalyticsData | null;
  analyticsLoading: boolean;
}

function formatCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

function formatDurationMs(ms: number): string {
  if (ms <= 0) return "—";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export default function DashboardStats({
  totalDevices,
  readyDevices,
  sessionsCount,
  sessionsLoading,
  analytics,
  analyticsLoading,
}: DashboardStatsProps) {
  const tokenPct = analytics?.tokens.limit
    ? Math.min(100, (analytics.tokens.used / analytics.tokens.limit) * 100)
    : 0;

  const items = [
    {
      label: "Ready fleet",
      value: `${readyDevices}/${totalDevices}`,
      hint: "online & unlocked",
    },
    {
      label: "Tools (7d)",
      value:
        analyticsLoading && !analytics
          ? "—"
          : formatCompact(analytics?.tools.total ?? 0),
      hint:
        analytics && analytics.tools.avgDurationMs > 0
          ? `avg ${formatDurationMs(analytics.tools.avgDurationMs)}`
          : "across all runs",
    },
    {
      label: "Success rate",
      value:
        analytics && analytics.tools.total > 0
          ? `${analytics.tools.successRate}%`
          : "—",
      hint:
        analytics && analytics.tools.failed > 0
          ? `${analytics.tools.failed} failed`
          : "no failures",
    },
    {
      label: "Avg AI time",
      value:
        analytics && analytics.messages.avgWorkSeconds > 0
          ? `${analytics.messages.avgWorkSeconds}s`
          : "—",
      hint: sessionsLoading
        ? "loading sessions"
        : `${sessionsCount} recent session${sessionsCount === 1 ? "" : "s"}`,
    },
  ];

  return (
    <section
      aria-label="Workspace telemetry"
      className="grid grid-cols-2 border-b border-brand-glow/[0.08] lg:grid-cols-5"
    >
      {items.map((item, idx) => (
        <div
          key={item.label}
          className={[
            "py-5 pr-4",
            idx > 0 ? "lg:border-l lg:border-brand-glow/[0.07] lg:pl-6" : "",
            idx === 1 || idx === 3
              ? "border-l border-brand-glow/[0.07] pl-5 lg:pl-6"
              : "",
            idx >= 2 ? "border-t border-brand-glow/[0.07] lg:border-t-0" : "",
          ].join(" ")}
        >
          <p className="text-[10px] font-medium tracking-[0.16em] text-brand-glow/40 uppercase">
            {item.label}
          </p>
          <p className="mt-2 font-mono text-[26px] leading-none font-semibold tracking-tight text-brand-glow tabular-nums">
            {item.value}
          </p>
          <p className="mt-2 text-[11px] text-brand-glow/38">{item.hint}</p>
        </div>
      ))}

      {/* Daily tokens slot */}
      <div className="col-span-2 border-t border-brand-glow/[0.07] py-5 lg:col-span-1 lg:border-l lg:border-t-0 lg:pl-6">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-medium tracking-[0.16em] text-brand-glow/40 uppercase">
            Tokens today
          </p>
          <span className="font-mono text-[10px] text-brand-glow/40 tabular-nums">
            {analytics ? `${Math.round(tokenPct)}%` : ""}
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5 font-mono tabular-nums">
          <span className="text-[26px] leading-none font-semibold tracking-tight text-brand-glow">
            {analyticsLoading && !analytics
              ? "—"
              : formatCompact(analytics?.tokens.used ?? 0)}
          </span>
          {analytics && (
            <span className="text-[11px] text-brand-glow/38">
              / {formatCompact(analytics.tokens.limit)}
            </span>
          )}
        </div>
        <div className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full bg-brand-glow/[0.08]">
          <div
            className="h-full rounded-full bg-brand-glow/75 transition-all duration-700 ease-out"
            style={{ width: `${tokenPct}%` }}
          />
        </div>
      </div>
    </section>
  );
}
