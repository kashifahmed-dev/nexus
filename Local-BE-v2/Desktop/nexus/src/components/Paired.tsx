import React, { useState } from "react";
import {
  Laptop,
  ArrowUpRight,
  LogOut,
  Wifi,
  WifiOff,
  PauseCircle,
  Play,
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
  const isToggleDisabled = !isConnected || isTogglingService || isServiceCooldown;
  const unpair = useNexusStore((state) => state.unpair);
  const startAgent = useNexusStore((state) => state.startAgent);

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
    <div className="flex flex-col w-full h-full max-w-xl mx-auto select-none">

      {/* ── Section Title ── */}
      <div className="mb-4">
        <h1 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
          Device Overview
        </h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          This PC is actively linked with your Nexus account
        </p>
      </div>

      {/* ── Primary Glass Card ── */}
      <div className="rounded-2xl bg-brand-surface/70 border border-brand-border/40
        shadow-[0_8px_30px_rgba(0,0,0,0.5)] backdrop-blur-xl p-5 space-y-5">

        {/* Device Header Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-brand/10 border border-brand-border/40
              flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(168,85,247,0.15)]">
              <Laptop className="w-5 h-5 text-brand-hover shrink-0" />
            </div>

            <div className="flex flex-col min-w-0">
              <p className="text-sm font-bold text-white truncate">
                {deviceName || "Nexus Desktop"}
              </p>
              <p className="text-[11px] font-mono text-zinc-400 truncate">
                Windows x64 · Agent v3.1.0
              </p>
            </div>
          </div>

          {/* Connection Status Badge */}
          <span
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border shrink-0 ${statusBadge.pill}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusBadge.dot}`} />
            {statusBadge.label}
          </span>
        </div>

        {/* Divider */}
        <div className="border-t border-brand-border/20" />

        {/* Nested Telemetry Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-brand-base/60 border border-brand-border/30 p-3.5 space-y-1">
            <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
              Local Pipe
            </p>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${isConnected ? "bg-emerald-400" : "bg-rose-500"}`}
                />
                <p className="text-xs font-mono text-zinc-200 font-medium">
                  {isConnected ? "Connected (IPC)" : "Offline"}
                </p>
              </div>
              {!isConnected && (
                <button
                  type="button"
                  onClick={() => void startAgent()}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand/20
                    border border-brand-border/50 text-[10px] font-semibold text-brand-glow
                    hover:bg-brand/30 cursor-pointer transition-colors"
                >
                  <Play className="w-2.5 h-2.5 shrink-0" />
                  Start
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-brand-base/60 border border-brand-border/30 p-3.5 space-y-1">
            <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
              Cloud Sync
            </p>
            <div className="flex items-center gap-1.5">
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
                    WebSocket Live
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

        {/* Divider */}
        <div className="border-t border-brand-border/20" />

        {/* Service Toggle Row */}
        <div className="flex items-center justify-between py-1">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-white">Background Service</p>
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
              ${isServiceEnabled ? "bg-brand" : "bg-zinc-700"}`}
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
        <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{unpairError}</span>
        </div>
      )}

      {/* ── Actions Row ── */}
      <div className="flex items-center justify-between gap-3 mt-4 px-1">
        <button
          type="button"
          title="Open Nexus Web Dashboard"
          onClick={() => window.open("https://nexuspcai.vercel.app", "_blank")}
          className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300
            hover:text-brand-glow hover:underline transition-all cursor-pointer"
        >
          <span>Open Web Dashboard</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-brand-hover" />
        </button>

        {/* Danger Revoke/Unpair Button */}
        <button
          type="button"
          title="Unpair this device"
          disabled={isUnpairing || !isConnected}
          onClick={handleUnpair}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full
            border border-rose-500/70 text-rose-400 text-xs font-semibold
            hover:bg-rose-500/20 hover:border-rose-500/60 hover:text-rose-300
            active:bg-red-950 active:border-white
            transform hover:scale-105 active:scale-95
            transition-all cursor-pointer shadow-sm disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
        >
          <LogOut className="w-3 h-3 shrink-0" />
          <span>{isUnpairing ? "Unpairing..." : "Unpair Device"}</span>
        </button>
      </div>

    </div>
  );
};

export default Paired;
