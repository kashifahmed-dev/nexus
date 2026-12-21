"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  Clock3,
  Command,
  Cpu,
  Laptop,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wifi,
  WifiOff,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { useAuthStore } from "@/store/userData.store";
import { useDeviceStore } from "@/store/device.store";
import { useChatStore } from "@/store/chatData.store";
import type { Device } from "@/store/types/deviceStore.types";

type DashboardSession = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  _count?: { messages: number };
};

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

function DeviceCard({ device }: { device: Device }) {
  const ready = device.online && device.service && device.isUnlocked;
  const isReconnecting = !device.online && device.status === "reconnecting";

  return (
    <article className="group rounded-2xl border border-brand-glow/[0.08] bg-brand-glow/[0.025] p-4 transition hover:border-brand-glow/[0.16] hover:bg-brand-glow/[0.04]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand-glow/10 bg-brand-glow/[0.045] text-brand-glow/75">
            <Laptop size={18} strokeWidth={1.7} />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-brand-glow">
              {device.deviceName || device.name || "Nexus device"}
            </h3>
            <p className="mt-1 truncate text-xs text-brand-glow/40">
              {device.ipAddress || `Device ${device.id.slice(0, 8)}`}
            </p>
          </div>
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-medium ${
          device.online
            ? "border-status-online/20 bg-status-online/[0.08] text-status-online"
            : isReconnecting
              ? "border-status-sudo/20 bg-status-sudo/[0.08] text-status-sudo"
              : "border-brand-glow/10 bg-brand-glow/[0.04] text-brand-glow/45"
        }`}>
          <span className={`size-1.5 rounded-full ${
            device.online
              ? "bg-status-online"
              : isReconnecting
                ? "animate-pulse bg-status-sudo"
                : "bg-brand-glow/30"
          }`} />
          {device.online ? "Online" : isReconnecting ? "Reconnecting" : "Offline"}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-brand-glow/[0.07] pt-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-brand-glow/45">
          <span className="inline-flex items-center gap-1.5">
            <span className={`size-1.5 rounded-full ${device.service ? "bg-status-online" : "bg-status-sudo"}`} />
            {device.service ? "Service ready" : "Service off"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={12} className={device.isUnlocked ? "text-status-online" : "text-brand-glow/30"} />
            {device.isUnlocked ? "Unlocked" : "Locked"}
          </span>
        </div>
        <Link
          href={`/devices/${device.id}`}
          aria-label={`Open settings for ${device.deviceName || device.name || "device"}`}
          className="rounded-lg p-1.5 text-brand-glow/40 transition hover:bg-brand-glow/[0.07] hover:text-brand-glow"
        >
          <ArrowUpRight size={15} />
        </Link>
      </div>
      {ready && (
        <Link href="/chat" className="mt-3 flex items-center justify-between rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.04] px-3 py-2 text-xs text-brand-glow/70 transition hover:bg-brand-glow/[0.08] hover:text-brand-glow">
          Ready to run commands <ArrowRight size={13} />
        </Link>
      )}
    </article>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const devices = useDeviceStore((state) => state.devices);
  const isDeviceLoading = useDeviceStore((state) => state.isDeviceLoading);
  const fetchDevices = useDeviceStore((state) => state.fetchDevices);
  const setActiveSession = useChatStore((state) => state.setActiveSession);
  const [sessions, setSessions] = useState<DashboardSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError(null);
    const result = await apiRequest<DashboardSession[]>("/chat/sessions", {
      method: "GET",
    });

    if (!result.success || !result.data) {
      setSessionsError(result.msg || "Could not load your recent sessions.");
      setSessions([]);
    } else {
      setSessions(result.data);
    }
    setSessionsLoading(false);
  }, []);

  useEffect(() => {
    let isCurrent = true;
    apiRequest<DashboardSession[]>("/chat/sessions", { method: "GET" }).then(
      (result) => {
        if (!isCurrent) return;
        if (!result.success || !result.data) {
          setSessionsError(result.msg || "Could not load your recent sessions.");
          setSessions([]);
        } else {
          setSessions(result.data);
        }
        setSessionsLoading(false);
      },
    );

    return () => {
      isCurrent = false;
    };
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchDevices(), loadSessions()]);
    setRefreshing(false);
  };

  const openSession = (sessionId: string) => {
    setActiveSession(sessionId);
    router.push(`/chat/${sessionId}`);
  };

  const onlineDevices = devices.filter((device) => device.online).length;
  const readyDevices = devices.filter(
    (device) => device.online && device.service && device.isUnlocked,
  ).length;
  const greetingName = user?.name?.trim().split(/\s+/)[0] || "Operator";

  return (
    <main className="flex-1 min-h-0 overflow-y-auto">
      <div className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <section className="relative overflow-hidden rounded-3xl border border-brand-glow/[0.09] bg-brand-card p-6 sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -right-16 -top-28 size-72 rounded-full border border-brand-glow/[0.05]" />
          <div className="pointer-events-none absolute -right-2 -top-16 size-44 rounded-full border border-brand-glow/[0.06]" />
          <div className="relative flex flex-col justify-between gap-7 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-glow/10 bg-brand-base/20 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-brand-glow/55">
                <Sparkles size={12} /> Nexus control center
              </div>
              <p className="text-sm text-brand-glow/45">Your workspace, at a glance</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-[-0.045em] text-brand-glow sm:text-4xl">
                Welcome back, {greetingName}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-brand-glow/50">
                Your devices and AI sessions are all in one place. Pick up where you left off or start something new.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => router.push("/auth/device-setup")}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-glow px-4 text-xs font-semibold text-brand-base transition hover:bg-brand-glow/85"
              >
                <Plus size={15} /> Pair a device
              </button>
              <Link href="/chat" className="inline-flex h-10 items-center gap-2 rounded-xl border border-brand-glow/10 bg-brand-glow/[0.04] px-4 text-xs font-medium text-brand-glow/75 transition hover:bg-brand-glow/[0.08] hover:text-brand-glow">
                <MessageSquare size={14} /> New chat
              </Link>
            </div>
          </div>
        </section>

        <section aria-label="Workspace overview" className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-brand-glow/[0.08] bg-brand-glow/[0.025] p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs text-brand-glow/45">
              <span>Paired devices</span><Laptop size={15} />
            </div>
            <div className="mt-3 flex items-end justify-between">
              <p className="text-3xl font-semibold tracking-tight text-brand-glow">{devices.length}</p>
              <span className="mb-1 text-[11px] text-brand-glow/40">{onlineDevices} online</span>
            </div>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-brand-glow/[0.07]">
              <div className="h-full rounded-full bg-status-online transition-all" style={{ width: devices.length ? `${(onlineDevices / devices.length) * 100}%` : "0%" }} />
            </div>
          </div>
          <div className="rounded-2xl border border-brand-glow/[0.08] bg-brand-glow/[0.025] p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs text-brand-glow/45">
              <span>Ready to control</span><Activity size={15} />
            </div>
            <div className="mt-3 flex items-end justify-between">
              <p className="text-3xl font-semibold tracking-tight text-brand-glow">{readyDevices}</p>
              <span className="mb-1 text-[11px] text-brand-glow/40">online, unlocked, service on</span>
            </div>
            <p className="mt-3 text-[11px] text-brand-glow/35">Device status syncs live through your secure connection.</p>
          </div>
          <div className="rounded-2xl border border-brand-glow/[0.08] bg-brand-glow/[0.025] p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs text-brand-glow/45">
              <span>Recent sessions</span><MessageSquare size={15} />
            </div>
            <div className="mt-3 flex items-end justify-between">
              <p className="text-3xl font-semibold tracking-tight text-brand-glow">{sessionsLoading ? "—" : sessions.length}</p>
              <span className="mb-1 text-[11px] text-brand-glow/40">loaded from your account</span>
            </div>
            <p className="mt-3 text-[11px] text-brand-glow/35">Synced from your Nexus account.</p>
          </div>
        </section>

        <div className="mt-8 grid grid-cols-1 gap-8 xl:grid-cols-[1.15fr_0.85fr]">
          <section>
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-brand-glow/35">Fleet</p>
                <h2 className="mt-1 text-lg font-semibold tracking-tight text-brand-glow">Your devices</h2>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={handleRefresh} aria-label="Refresh dashboard data" disabled={refreshing} className="inline-flex size-9 items-center justify-center rounded-xl border border-brand-glow/[0.08] text-brand-glow/45 transition hover:bg-brand-glow/[0.06] hover:text-brand-glow disabled:opacity-40">
                  <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
                </button>
                <Link href="/devices" className="inline-flex items-center gap-1.5 text-xs text-brand-glow/50 transition hover:text-brand-glow">
                  Manage <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            {isDeviceLoading && devices.length === 0 ? (
              <div className="flex min-h-44 items-center justify-center rounded-2xl border border-brand-glow/[0.08] bg-brand-glow/[0.02] text-sm text-brand-glow/40">Loading connected devices…</div>
            ) : devices.length === 0 ? (
              <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-brand-glow/[0.13] bg-brand-glow/[0.02] px-6 text-center">
                <div className="flex size-12 items-center justify-center rounded-2xl border border-brand-glow/10 bg-brand-glow/[0.04] text-brand-glow/65"><Laptop size={20} /></div>
                <h3 className="mt-4 text-sm font-semibold text-brand-glow">Connect your first device</h3>
                <p className="mt-1.5 max-w-sm text-xs leading-5 text-brand-glow/45">Pair the Nexus companion to run commands, inspect your system, and control your PC from chat.</p>
                <button type="button" onClick={() => router.push("/auth/device-setup")} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-glow px-3.5 py-2 text-xs font-semibold text-brand-base transition hover:bg-brand-glow/85"><Plus size={14} /> Start device setup</button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {devices.slice(0, 4).map((device) => <DeviceCard key={device.id} device={device} />)}
              </div>
            )}
            {devices.length > 4 && <Link href="/devices" className="mt-3 inline-flex items-center gap-1 text-xs text-brand-glow/45 hover:text-brand-glow">View all {devices.length} devices <ArrowRight size={13} /></Link>}
          </section>

          <section>
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-brand-glow/35">Workspace</p>
                <h2 className="mt-1 text-lg font-semibold tracking-tight text-brand-glow">Recent sessions</h2>
              </div>
              <Link href="/chat" className="inline-flex items-center gap-1.5 text-xs text-brand-glow/50 transition hover:text-brand-glow">Open chat <ArrowRight size={13} /></Link>
            </div>
            <div className="overflow-hidden rounded-2xl border border-brand-glow/[0.08] bg-brand-glow/[0.02]">
              {sessionsLoading ? (
                <div className="space-y-3 p-4" aria-label="Loading sessions"><div className="h-10 animate-pulse rounded-xl bg-brand-glow/[0.05]" /><div className="h-10 animate-pulse rounded-xl bg-brand-glow/[0.05]" /><div className="h-10 animate-pulse rounded-xl bg-brand-glow/[0.05]" /></div>
              ) : sessionsError ? (
                <div className="p-5">
                  <p className="text-sm text-status-sudo/90">Sessions could not be loaded</p>
                  <p className="mt-1 text-xs leading-5 text-brand-glow/40">{sessionsError}</p>
                  <button type="button" onClick={() => void loadSessions()} className="mt-3 text-xs text-brand-glow/75 underline decoration-white/20 underline-offset-4 hover:text-brand-glow">Try again</button>
                </div>
              ) : sessions.length === 0 ? (
                <div className="flex min-h-48 flex-col items-center justify-center px-5 text-center">
                  <div className="flex size-10 items-center justify-center rounded-xl border border-brand-glow/10 text-brand-glow/50"><Bot size={18} /></div>
                  <p className="mt-3 text-sm font-medium text-brand-glow/80">No sessions yet</p>
                  <p className="mt-1 text-xs text-brand-glow/40">Start a chat and your conversations will show up here.</p>
                  <Link href="/chat" className="mt-3 inline-flex items-center gap-1.5 text-xs text-brand-glow/70 hover:text-brand-glow">Start a chat <ArrowRight size={13} /></Link>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {sessions.slice(0, 6).map((session) => (
                    <button key={session.id} type="button" onClick={() => openSession(session.id)} className="group flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-brand-glow/[0.04]">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.035] text-brand-glow/45"><MessageSquare size={15} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-brand-glow/80 group-hover:text-brand-glow">{session.title || "Untitled session"}</span>
                        <span className="mt-1 flex items-center gap-1 text-[10px] text-brand-glow/35"><Clock3 size={11} /> {dateLabel(session.updatedAt || session.createdAt)}</span>
                      </span>
                      <ArrowUpRight size={15} className="shrink-0 text-brand-glow/25 transition group-hover:text-brand-glow/75" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        <section className="mt-8 rounded-2xl border border-brand-glow/[0.08] bg-brand-glow/[0.02] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-brand-glow/35">Shortcuts</p>
              <h2 className="mt-1 text-base font-semibold text-brand-glow">Keep moving</h2>
              <p className="mt-1 text-xs text-brand-glow/40">Jump straight to the tools you use most.</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Link href="/chat" className="flex items-center gap-2 rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.025] px-3 py-2.5 text-xs text-brand-glow/65 transition hover:bg-brand-glow/[0.06] hover:text-brand-glow"><Command size={14} /> Chat</Link>
              <Link href="/devices" className="flex items-center gap-2 rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.025] px-3 py-2.5 text-xs text-brand-glow/65 transition hover:bg-brand-glow/[0.06] hover:text-brand-glow"><Cpu size={14} /> Devices</Link>
              <Link href="/images" className="flex items-center gap-2 rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.025] px-3 py-2.5 text-xs text-brand-glow/65 transition hover:bg-brand-glow/[0.06] hover:text-brand-glow"><Check size={14} /> Screenshots</Link>
              <Link href="/mcp" className="flex items-center gap-2 rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.025] px-3 py-2.5 text-xs text-brand-glow/65 transition hover:bg-brand-glow/[0.06] hover:text-brand-glow"><Wifi size={14} /> MCP access</Link>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-2 border-t border-brand-glow/[0.06] pt-4 text-[10px] text-brand-glow/35">
            {onlineDevices > 0 ? <Wifi size={12} className="text-status-online" /> : <WifiOff size={12} />}
            {onlineDevices > 0 ? `${onlineDevices} device${onlineDevices === 1 ? "" : "s"} reporting live status` : "No devices currently reporting live status"}
          </div>
        </section>
      </div>
    </main>
  );
}
