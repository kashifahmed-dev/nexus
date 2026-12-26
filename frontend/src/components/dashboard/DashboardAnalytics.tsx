"use client";

import { motion } from "motion/react";
import { IconRefresh } from "@tabler/icons-react";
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

const EASE = [0.22, 1, 0.36, 1] as const;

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

  return (
    <section aria-label="Usage analytics" className="pt-8">
      <div className="mb-5 flex items-baseline justify-between gap-3">
        <div>
          <p className="text-[10px] font-medium tracking-[0.18em] text-brand-glow/35 uppercase">
            Activity
          </p>
          <h2 className="mt-1 text-base font-semibold tracking-tight text-brand-glow">
            Last 7 days
          </h2>
        </div>

        <button
          type="button"
          onClick={onRetry}
          disabled={loading}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-brand-glow/45 transition hover:text-brand-glow disabled:opacity-40 cursor-pointer"
        >
          <IconRefresh size={13} className={loading ? "animate-spin" : ""} />
          <span>Sync</span>
        </button>
      </div>

      {loading && !analytics ? (
        <div className="grid grid-cols-1 gap-8 border-t border-brand-glow/[0.07] pt-6 md:grid-cols-2">
          <div className="h-44 animate-pulse rounded-lg bg-brand-glow/[0.03]" />
          <div className="h-44 animate-pulse rounded-lg bg-brand-glow/[0.03]" />
        </div>
      ) : error && !analytics ? (
        <div className="flex items-center justify-between gap-4 border-t border-brand-glow/[0.07] py-6">
          <p className="text-xs text-brand-glow/55">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="text-xs font-medium text-brand-glow underline decoration-brand-glow/30 underline-offset-4 hover:decoration-brand-glow cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : analytics ? (
        <div className="grid grid-cols-1 gap-8 border-t border-brand-glow/[0.07] pt-6 md:grid-cols-[1.15fr_1fr]">
          {/* 7-Day Daily Tool Runs */}
          <div>
            <div className="mb-4 flex items-center justify-between text-[11px]">
              <span className="font-medium text-brand-glow/70">
                Daily tool runs
              </span>
              <span className="font-mono text-brand-glow/40 tabular-nums">
                {analytics.dailyActivity.reduce((sum, d) => sum + d.tools, 0)}{" "}
                total
              </span>
            </div>

            <div className="flex h-44 items-end gap-2.5 border-b border-brand-glow/[0.08] pb-3">
              {analytics.dailyActivity.map((day, idx) => {
                const heightPct =
                  day.tools > 0
                    ? Math.max(10, (day.tools / maxDailyTools) * 100)
                    : 3;
                return (
                  <div
                    key={day.date}
                    className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="font-mono text-[10px] text-brand-glow/55 opacity-0 transition-opacity group-hover:opacity-100 tabular-nums">
                      {day.tools}
                    </span>
                    <div className="flex w-full flex-1 items-end justify-center">
                      <motion.div
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{
                          duration: 0.5,
                          delay: idx * 0.045,
                          ease: EASE,
                        }}
                        style={{
                          height: `${heightPct}%`,
                          transformOrigin: "bottom",
                        }}
                        title={`${day.date}: ${day.tools} tool run${day.tools === 1 ? "" : "s"}`}
                        className={`w-full max-w-9 rounded-t-[4px] transition-colors ${
                          day.tools > 0
                            ? "bg-brand-glow/70 group-hover:bg-brand-glow"
                            : "bg-brand-glow/[0.07]"
                        }`}
                      />
                    </div>
                    <span className="text-[10px] tracking-wide text-brand-glow/40">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top Tools Leaderboard */}
          <div>
            <div className="mb-4 flex items-center justify-between text-[11px]">
              <span className="font-medium text-brand-glow/70">Top tools</span>
              <span className="font-mono text-brand-glow/40 tabular-nums">
                {analytics.images.active} screenshots
              </span>
            </div>

            {analytics.tools.breakdown.length === 0 ? (
              <div className="flex h-44 items-center justify-center border-b border-brand-glow/[0.08] text-xs text-brand-glow/40">
                No tool runs yet.
              </div>
            ) : (
              <div className="space-y-3.5 border-b border-brand-glow/[0.08] pb-5">
                {analytics.tools.breakdown.slice(0, 5).map((item, idx) => {
                  const meta = getToolMetaByName(item.toolName);
                  const pct = Math.max(4, (item.count / maxToolCount) * 100);
                  return (
                    <div key={item.toolName} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex min-w-0 items-center gap-2 text-brand-glow/80">
                          <span className="shrink-0 text-brand-glow/45">
                            {meta.icon}
                          </span>
                          <span className="truncate font-medium">
                            {formatToolName(item.toolName)}
                          </span>
                          {item.failed > 0 && (
                            <span className="shrink-0 font-mono text-[10px] text-status-offline">
                              {item.failed} err
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-brand-glow/55 tabular-nums">
                          {item.count}
                        </span>
                      </div>
                      <div className="h-[3px] overflow-hidden rounded-full bg-brand-glow/[0.06]">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration: 0.55,
                            delay: 0.1 + idx * 0.05,
                            ease: EASE,
                          }}
                          style={{
                            width: `${pct}%`,
                            transformOrigin: "left",
                          }}
                          className="h-full rounded-full bg-brand-glow/65"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
