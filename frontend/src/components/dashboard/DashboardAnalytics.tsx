"use client";

import {
  IconBolt,
  IconChartBar,
  IconClock,
  IconPhoto,
  IconRefresh,
  IconShieldCheck,
} from "@tabler/icons-react";
import {
  formatToolName,
  getToolMetaByName,
} from "@/components/chat/UI/toolMeta";
import type { DashboardAnalyticsData } from "./types";

interface DashboardAnalyticsProps {
  analytics: DashboardAnalyticsData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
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

function AnalyticsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-2xl border border-brand-border/40 bg-brand-glow/[0.025]"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-52 animate-pulse rounded-2xl border border-brand-border/40 bg-brand-glow/[0.025]" />
        <div className="h-52 animate-pulse rounded-2xl border border-brand-border/40 bg-brand-glow/[0.025]" />
      </div>
    </div>
  );
}

export default function DashboardAnalytics({
  analytics,
  loading,
  error,
  onRetry,
}: DashboardAnalyticsProps) {
  const maxToolCount = Math.max(
    1,
    ...(analytics?.tools.breakdown.map((item) => item.count) ?? [1]),
  );
  const maxDailyTools = Math.max(
    1,
    ...(analytics?.dailyActivity.map((day) => day.tools) ?? [1]),
  );
  const tokenPct = analytics?.tokens.limit
    ? Math.min(100, (analytics.tokens.used / analytics.tokens.limit) * 100)
    : 0;

  return (
    <section aria-label="Usage analytics" className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <IconChartBar size={16} className="text-brand-glow/60" />
          <h2 className="text-sm font-semibold tracking-tight text-brand-glow">
            Analytics
          </h2>
          <span className="text-[11px] text-brand-glow/40">Last 7 days</span>
        </div>

        <button
          type="button"
          onClick={onRetry}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-brand-border/50 bg-brand-glow/[0.02] px-2.5 py-1 text-[11px] font-medium text-brand-glow/60 transition hover:border-brand-border hover:text-brand-glow disabled:opacity-50 cursor-pointer"
        >
          <IconRefresh size={13} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {loading && !analytics ? (
        <AnalyticsSkeleton />
      ) : error && !analytics ? (
        <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-brand-border/50 bg-brand-glow/[0.02] px-6 py-8 text-center">
          <p className="text-xs text-brand-glow/60">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg border border-brand-border/60 bg-brand-card px-3 py-1.5 text-[11px] font-medium text-brand-glow/85 transition hover:border-brand hover:text-brand-glow cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : analytics ? (
        <div className="space-y-4">
          {/* Compact KPI Strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-brand-border/50 bg-brand-glow/[0.025] p-4">
              <div className="flex items-center justify-between text-[11px] text-brand-glow/50">
                <span>Tools run</span>
                <IconBolt size={14} />
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-brand-glow">
                {formatCompact(analytics.tools.total)}
              </p>
              <p className="mt-1 text-[11px] text-brand-glow/40">
                {analytics.tools.avgDurationMs > 0
                  ? `avg ${formatDurationMs(analytics.tools.avgDurationMs)} / step`
                  : "across all sessions"}
              </p>
            </div>

            <div className="rounded-2xl border border-brand-border/50 bg-brand-glow/[0.025] p-4">
              <div className="flex items-center justify-between text-[11px] text-brand-glow/50">
                <span>Success rate</span>
                <IconShieldCheck size={14} />
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-brand-glow">
                {analytics.tools.total > 0
                  ? `${analytics.tools.successRate}%`
                  : "—"}
              </p>
              <p className="mt-1 text-[11px] text-brand-glow/40">
                {analytics.tools.failed > 0
                  ? `${analytics.tools.failed} failed step${analytics.tools.failed === 1 ? "" : "s"}`
                  : "no failures recorded"}
              </p>
            </div>

            <div className="rounded-2xl border border-brand-border/50 bg-brand-glow/[0.025] p-4">
              <div className="flex items-center justify-between text-[11px] text-brand-glow/50">
                <span>Avg AI time</span>
                <IconClock size={14} />
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-brand-glow">
                {analytics.messages.avgWorkSeconds > 0
                  ? `${analytics.messages.avgWorkSeconds}s`
                  : "—"}
              </p>
              <p className="mt-1 text-[11px] text-brand-glow/40">
                {analytics.messages.userPrompts} prompts ·{" "}
                {analytics.messages.abortedCount} stopped
              </p>
            </div>

            <div className="rounded-2xl border border-brand-border/50 bg-brand-glow/[0.025] p-4">
              <div className="flex items-center justify-between text-[11px] text-brand-glow/50">
                <span>Tokens today</span>
                <IconPhoto size={14} className="opacity-70" />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <p className="text-2xl font-semibold tracking-tight text-brand-glow">
                  {formatCompact(analytics.tokens.used)}
                </p>
                <span className="text-[11px] text-brand-glow/40">
                  / {formatCompact(analytics.tokens.limit)}
                </span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-brand-glow/[0.08]">
                <div
                  className="h-full rounded-full bg-brand-glow/75 transition-all duration-500"
                  style={{ width: `${tokenPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Breakdown + 7-day trend */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Top Tools Breakdown */}
            <div className="rounded-2xl border border-brand-border/50 bg-brand-glow/[0.02] p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-brand-glow/85">
                  Top tools executed
                </h3>
                <span className="text-[11px] text-brand-glow/40">
                  {analytics.images.active} active screenshots
                </span>
              </div>

              {analytics.tools.breakdown.length === 0 ? (
                <div className="flex h-36 items-center justify-center text-xs text-brand-glow/45">
                  Run a task in Chat to see tool analytics here.
                </div>
              ) : (
                <div className="space-y-3">
                  {analytics.tools.breakdown.map((item) => {
                    const meta = getToolMetaByName(item.toolName);
                    const pct = Math.max(4, (item.count / maxToolCount) * 100);
                    return (
                      <div key={item.toolName} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex min-w-0 items-center gap-2 text-brand-glow/80">
                            <span className="text-brand-glow/55">
                              {meta.icon}
                            </span>
                            <span className="truncate font-medium">
                              {formatToolName(item.toolName)}
                            </span>
                            {item.failed > 0 && (
                              <span className="shrink-0 rounded bg-status-offline/15 px-1.5 py-0.5 text-[9px] font-medium text-status-offline">
                                {item.failed} failed
                              </span>
                            )}
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-brand-glow/60">
                            {item.count}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-brand-glow/[0.06]">
                          <div
                            className="h-full rounded-full bg-brand-glow/70 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 7-Day Activity Bar Chart */}
            <div className="rounded-2xl border border-brand-border/50 bg-brand-glow/[0.02] p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-brand-glow/85">
                  Daily tool runs
                </h3>
                <span className="text-[11px] text-brand-glow/40">
                  {analytics.dailyActivity.reduce((sum, d) => sum + d.tools, 0)}{" "}
                  in 7 days
                </span>
              </div>

              <div className="flex h-40 items-end justify-between gap-2 pt-4">
                {analytics.dailyActivity.map((day) => {
                  const heightPct =
                    day.tools > 0
                      ? Math.max(10, (day.tools / maxDailyTools) * 100)
                      : 4;
                  return (
                    <div
                      key={day.date}
                      className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                    >
                      <span className="text-[10px] font-mono text-brand-glow/45 opacity-0 transition-opacity group-hover:opacity-100">
                        {day.tools}
                      </span>
                      <div className="flex w-full flex-1 items-end justify-center">
                        <div
                          title={`${day.date}: ${day.tools} tool run${day.tools === 1 ? "" : "s"}`}
                          className={`w-full max-w-8 rounded-t-md transition-all duration-500 ${
                            day.tools > 0
                              ? "bg-brand-glow/75 group-hover:bg-brand-glow"
                              : "bg-brand-glow/[0.08]"
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-brand-glow/45">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
