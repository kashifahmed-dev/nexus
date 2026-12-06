import React, { useState } from "react";
import {
  Laptop,
  ArrowUpRight,
  LogOut,
  Wifi,
  WifiOff,
  PauseCircle,
  Play,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useNexusStore } from "../store/useNexusStore";

const Paired = () => {
  const [isUnpairing, setIsUnpairing] = useState(false);
  const [unpairError, setUnpairError] = useState<string | null>(null);
  const deviceName = useNexusStore((state) => state.deviceName);
  const isCloudConnected = useNexusStore((state) => state.isCloudConnected);
  const isConnected = useNexusStore((state) => state.isConnected);
  const isServiceEnabled = useNexusStore((state) => state.isServiceEnabled);
  const isTogglingService = useNexusStore((state) => state.isTogglingService);
  const isServiceCooldown = useNexusStore((state) => state.isServiceCooldown);
  const toggleService = useNexusStore((state) => state.toggleService);
  const unpair = useNexusStore((state) => state.unpair);
  const startAgent = useNexusStore((state) => state.startAgent);
  const isStartingAgent = useNexusStore((state) => state.isStartingAgent);

  const isToggleDisabled =
    !isConnected || isTogglingService || isServiceCooldown;

  const handleUnpair = async () => {
    setIsUnpairing(true);
    setUnpairError(null);
    try {
      const result = await unpair();
      if (!result.success) {
        setUnpairError(result.error || "Failed to unpair device");
      }
    } finally {
      setIsUnpairing(false);
    }
  };

  const statusBadge = !isConnected
    ? {
        label: "AGENT OFFLINE",
        pill: "bg-rose-500/10 border-rose-500/30 text-rose-400",
        dot: "bg-rose-500",
      }
    : !isServiceEnabled
      ? {
          label: "PAUSED",
          pill: "bg-zinc-500/10 border-zinc-500/30 text-zinc-300",
          dot: "bg-zinc-400",
        }
      : isCloudConnected
        ? {
            label: "LIVE",
            pill: "bg-emerald-500/10 border-emerald-500/30 text-emerald-400",
            dot: "bg-emerald-400 animate-pulse",
          }
        : {
            label: "CONNECTING",
            pill: "bg-amber-500/10 border-amber-500/30 text-amber-300",
            dot: "bg-amber-400 animate-pulse",
          };

  return (
    <div className="flex flex-col w-full max-w-xl mx-auto select-none">
      {/* ── Section Header ── */}
      <div className="mb-5">
        <h1 className="text-base font-semibold text-white tracking-tight">
          Device Overview
        </h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          This PC is actively linked with your Nexus account
        </p>
      </div>

      {/* ── Primary Glass Card ── */}
      <div
        className="rounded-2xl bg-brand-surface/70 border border-white/[0.08]
          shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_16px_40px_rgba(0,0,0,0.45)]
          backdrop-blur-xl p-5 space-y-5"
      >
        {/* Device Header Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-11 h-11 rounded-xl bg-brand/12 border border-brand/25
                flex items-center justify-center shrink-0
                shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
            >
              <Laptop className="w-5 h-5 text-brand-glow shrink-0" />
            </div>

            <div className="flex flex-col min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {deviceName || "Nexus Desktop"}
              </p>
              <p className="text-[11px] font-mono text-zinc-400 truncate">
                Windows x64 · Agent v3.1.0
              </p>
            </div>
          </div>

          <span
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide border shrink-0 ${statusBadge.pill}`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusBadge.dot}`}
            />
            {statusBadge.label}
          </span>
        </div>

        <div className="border-t border-white/[0.06]" />

        {/* Telemetry Wells */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#0b0816]/85 border border-white/[0.06] p-3.5 space-y-1.5">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
              Background Service
            </p>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isConnected ? "bg-emerald-400" : "bg-rose-500"
                  }`}
                />
                <p className="text-xs font-mono text-zinc-200 font-medium">
                  {isConnected ? "Online" : "Offline"}
                </p>
              </div>
              {!isConnected && (
                <button
                  type="button"
                  disabled={isStartingAgent}
                  onClick={() => void startAgent()}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand/20
                    border border-brand/35 text-[10px] font-semibold text-brand-glow
                    hover:bg-brand/30 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isStartingAgent ? (
                    <>
                      <Loader2 className="w-2.5 h-2.5 animate-spin shrink-0" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <Play className="w-2.5 h-2.5 shrink-0" />
                      Start
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[#0b0816]/85 border border-white/[0.06] p-3.5 space-y-1.5">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
              Cloud Sync
            </p>
            <div className="flex items-center gap-2">
              {!isConnected ? (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <p className="text-xs font-mono text-rose-300 font-medium">
                    Waiting for Agent
                  </p>
                </>
              ) : !isServiceEnabled ? (
                <>
                  <PauseCircle className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <p className="text-xs font-mono text-zinc-300 font-medium">
                    Service Paused
                  </p>
                </>
              ) : isCloudConnected ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <p className="text-xs font-mono text-zinc-200 font-medium">
                    Connected to Cloud
                  </p>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <p className="text-xs font-mono text-amber-300 font-medium">
                    Reconnecting
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.06]" />

        {/* Service Toggle Row */}
        <div className="flex items-center justify-between gap-4 py-0.5">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-zinc-100">
              Background Service
            </p>
            <p className="text-xs text-zinc-400">
              {!isConnected
                ? "Start the companion agent to manage service status"
                : isTogglingService
                  ? "Updating service status..."
                  : isServiceCooldown
                    ? "Wait a moment before toggling again"
                    : isServiceEnabled
                      ? "Agent is actively processing commands"
                      : "Agent is suspended"}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isServiceEnabled}
            disabled={isToggleDisabled}
            title={
              isToggleDisabled
                ? "Please wait before changing service status"
                : isServiceEnabled
                  ? "Disable service"
                  : "Enable service"
            }
            onClick={toggleService}
            className={`relative inline-flex h-6 w-11 shrink-0 rounded-full
              transition-colors duration-200
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-hover
              ${isToggleDisabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}
              ${
                isServiceEnabled
                  ? "bg-brand shadow-[0_0_12px_rgba(168,85,247,0.35)]"
                  : "bg-zinc-700/80"
              }`}
          >
            <span
              className={`inline-block h-5 w-5 mt-0.5 rounded-full bg-white
                shadow-sm transition-transform duration-200 ${
                  isServiceEnabled ? "translate-x-5" : "translate-x-0.5"
                }`}
            />
          </button>
        </div>
      </div>

      {unpairError && (
        <div className="mt-3 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{unpairError}</span>
        </div>
      )}

      {/* ── Actions Row ── */}
      <div className="flex items-center justify-between gap-3 mt-4 px-1">
        <button
          type="button"
          title="Open Nexus Web Dashboard"
          onClick={() => window.open("https://nexuspcai.vercel.app", "_blank")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg
            bg-white/[0.04] border border-white/[0.08] text-xs font-medium text-zinc-200
            hover:bg-white/[0.08] hover:border-white/[0.15] transition-colors cursor-pointer"
        >
          <span>Open Web Dashboard</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-brand-hover" />
        </button>

        <button
          type="button"
          title="Unpair this device"
          disabled={isUnpairing || !isConnected}
          onClick={handleUnpair}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-950 text-red-200 hover:bg-red-900
            transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>{isUnpairing ? "Unpairing..." : "Unpair Device"}</span>
        </button>
      </div>
    </div>
  );
};

export default Paired;
