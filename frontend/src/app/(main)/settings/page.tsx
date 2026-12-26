"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  IconArrowRight,
  IconBolt,
  IconDeviceDesktop,
  IconLogout,
  IconPhoto,
  IconPlugConnected,
  IconRefresh,
  IconUser,
} from "@tabler/icons-react";
import { apiRequest } from "@/lib/api";
import { useAuthStore } from "@/store/userData.store";
import { useDeviceStore } from "@/store/device.store";
import FadeIn from "@/components/ui/FadeIn";
import type { TokenUsageSummary } from "@/components/chat/UI/InputSendBox";

export default function SettingsPage() {
  const router = useRouter();
  const { token, user, _hasHydrated, logout } = useAuthStore();
  const devices = useDeviceStore((s) => s.devices);

  const [usage, setUsage] = useState<TokenUsageSummary | null>(null);
  const [loadingUsage, setLoadingUsage] = useState(true);
  const [usageError, setUsageError] = useState<string | null>(null);

  const fetchUsage = useCallback(async () => {
    if (!token || !_hasHydrated) return;
    setLoadingUsage(true);
    setUsageError(null);

    const res = await apiRequest<TokenUsageSummary>("/chat/usage", {
      method: "GET",
    });

    if (res.success && res.data) {
      setUsage(res.data);
    } else {
      setUsageError(res.msg || "Could not load today's token usage.");
    }

    setLoadingUsage(false);
  }, [token, _hasHydrated]);

  useEffect(() => {
    if (!token || !_hasHydrated) return;
    const timer = window.setTimeout(() => {
      void fetchUsage();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [token, _hasHydrated, fetchUsage]);

  const handleSignOut = () => {
    logout();
    router.push("/auth/login");
  };

  const initials = user?.name?.trim().slice(0, 2).toUpperCase() || "NX";
  const ratio =
    usage && usage.limit > 0
      ? Math.min(1, Math.max(0, usage.used / usage.limit))
      : 0;
  const pct = Math.round(ratio * 100);
  const barColor =
    ratio >= 0.95
      ? "bg-status-offline"
      : ratio >= 0.8
        ? "bg-status-sudo"
        : "bg-brand";

  const onlineDevices = devices.filter((d) => d.online).length;

  return (
    <div className="flex-1 overflow-y-auto bg-brand-base px-4 py-6 text-brand-glow sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-6 pb-10">
        {/* Header */}
        <FadeIn y={8}>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-brand-glow">
              Account Settings
            </h1>
            <p className="mt-1 text-xs text-brand-glow/65">
              Manage your profile, daily AI token quota, and workspace shortcuts.
            </p>
          </div>
        </FadeIn>

        {/* Profile Card */}
        <FadeIn delay={0.05} y={10}>
          <section className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-brand-glow/15 bg-brand-glow text-sm font-bold text-brand-base">
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-sm font-semibold text-brand-glow">
                      {user?.name || "Nexus User"}
                    </h2>
                    {user?.role && (
                      <span className="rounded-full border border-brand-border/60 bg-brand-card px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-brand-glow/70">
                        {user.role}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-brand-glow/60">
                    {user?.email || "Signed in"}
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border/50 bg-brand-card px-3 py-1.5 text-xs text-brand-glow/75">
                <IconUser size={14} />
                <span>Active session</span>
              </div>
            </div>
          </section>
        </FadeIn>

        {/* Daily AI Token Quota */}
        <section className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand-border/60 bg-brand-card text-brand-glow">
                <IconBolt size={18} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-brand-glow">
                  Daily AI Token Quota
                </h2>
                <p className="text-xs text-brand-glow/60">
                  Resets automatically every day at 00:00 UTC.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void fetchUsage()}
              disabled={loadingUsage}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border/60 bg-brand-card px-3 py-1.5 text-xs font-medium text-brand-glow/90 transition hover:border-brand hover:text-brand-glow disabled:opacity-50 cursor-pointer"
            >
              <IconRefresh
                size={14}
                className={loadingUsage ? "animate-spin" : ""}
              />
              <span>Refresh</span>
            </button>
          </div>

          {usageError ? (
            <div className="rounded-xl border border-status-offline/40 bg-status-offline/10 px-3.5 py-2.5 text-xs text-status-offline">
              {usageError}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-mono text-brand-glow">
                  {usage ? usage.used.toLocaleString() : "—"} /{" "}
                  {usage ? usage.limit.toLocaleString() : "1,000,000"} tokens
                </span>
                <span className="text-brand-glow/65">{pct}% used</span>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-brand-card">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-brand-glow/55">
                <span>
                  {usage
                    ? `${usage.remaining.toLocaleString()} tokens remaining today`
                    : "Loading quota..."}
                </span>
                {usage?.resetAt && (
                  <span>
                    Resets {new Date(usage.resetAt).toLocaleString()}
                  </span>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Workspace Shortcuts */}
        <section className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5 space-y-3">
          <h2 className="text-sm font-semibold text-brand-glow">Workspace</h2>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <Link
              href="/devices"
              className="group flex items-center justify-between rounded-xl border border-brand-border/50 bg-brand-card px-3.5 py-3 text-xs transition hover:border-brand/60"
            >
              <div className="flex items-center gap-2.5">
                <IconDeviceDesktop size={16} className="text-brand-glow/75" />
                <div>
                  <p className="font-medium text-brand-glow">Devices</p>
                  <p className="text-[11px] text-brand-glow/55">
                    {onlineDevices} of {devices.length} online
                  </p>
                </div>
              </div>
              <IconArrowRight
                size={14}
                className="text-brand-glow/40 transition group-hover:translate-x-0.5 group-hover:text-brand-glow"
              />
            </Link>

            <Link
              href="/images"
              className="group flex items-center justify-between rounded-xl border border-brand-border/50 bg-brand-card px-3.5 py-3 text-xs transition hover:border-brand/60"
            >
              <div className="flex items-center gap-2.5">
                <IconPhoto size={16} className="text-brand-glow/75" />
                <div>
                  <p className="font-medium text-brand-glow">Screenshots</p>
                  <p className="text-[11px] text-brand-glow/55">
                    Manage PC captures
                  </p>
                </div>
              </div>
              <IconArrowRight
                size={14}
                className="text-brand-glow/40 transition group-hover:translate-x-0.5 group-hover:text-brand-glow"
              />
            </Link>

            <Link
              href="/mcp"
              className="group flex items-center justify-between rounded-xl border border-brand-border/50 bg-brand-card px-3.5 py-3 text-xs transition hover:border-brand/60"
            >
              <div className="flex items-center gap-2.5">
                <IconPlugConnected size={16} className="text-brand-glow/75" />
                <div>
                  <p className="font-medium text-brand-glow">MCP Connect</p>
                  <p className="text-[11px] text-brand-glow/55">
                    External AI clients
                  </p>
                </div>
              </div>
              <IconArrowRight
                size={14}
                className="text-brand-glow/40 transition group-hover:translate-x-0.5 group-hover:text-brand-glow"
              />
            </Link>
          </div>
        </section>

        {/* Sign Out */}
        <section className="flex items-center justify-between rounded-2xl border border-brand-border/50 bg-brand-surface p-5">
          <div>
            <h2 className="text-sm font-semibold text-brand-glow">Sign Out</h2>
            <p className="mt-0.5 text-xs text-brand-glow/60">
              End your current web session on this browser.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-xl border border-status-offline/40 bg-status-offline/15 px-4 py-2 text-xs font-semibold text-status-offline transition hover:bg-status-offline/25 cursor-pointer"
          >
            <IconLogout size={15} />
            <span>Sign Out</span>
          </button>
        </section>
      </div>
    </div>
  );
}
