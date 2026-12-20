import React from "react";
import { WifiOff, Loader2, Play, Laptop } from "lucide-react";
import { useNexusStore } from "../store/useNexusStore";

const PendingUnpair = () => {
  const deviceName = useNexusStore((state) => state.deviceName);
  const isConnected = useNexusStore((state) => state.isConnected);
  const isCloudConnected = useNexusStore((state) => state.isCloudConnected);
  const isStartingAgent = useNexusStore((state) => state.isStartingAgent);
  const startAgent = useNexusStore((state) => state.startAgent);

  const isOffline = !isConnected || !isCloudConnected;

  return (
    <div className="nx-page flex flex-col w-full max-w-xl mx-auto select-none">
      {/* ── Section Header ── */}
      <div className="mb-5">
        <h1 className="text-base font-semibold text-white tracking-tight">
          Finishing Unpair
        </h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          Syncing device removal with your Nexus cloud account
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
                {!isConnected
                  ? "Companion agent offline"
                  : !isCloudConnected
                    ? "Waiting for internet connection..."
                    : "Revoking cloud credentials..."}
              </p>
            </div>
          </div>

          {!isConnected ? (
            <button
              type="button"
              disabled={isStartingAgent}
              onClick={() => void startAgent()}
              title="Start background companion agent"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide
                bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20
                shrink-0 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isStartingAgent ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                  STARTING...
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 shrink-0" />
                  START AGENT
                </>
              )}
            </button>
          ) : isOffline ? (
            <span
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide
                bg-rose-500/15 border border-rose-500/35 text-rose-300 shrink-0"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
              OFFLINE
            </span>
          ) : (
            <span
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide
                bg-brand/15 border border-brand/35 text-brand-glow shrink-0"
            >
              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              WORKING
            </span>
          )}
        </div>

        <div className="border-t border-white/[0.06]" />

        {/* ── Visual Status Box ── */}
        {isOffline ? (
          <div
            className="flex flex-col items-center justify-center rounded-2xl
              bg-rose-500/[0.08] border border-rose-500/25 py-8 px-6 text-center space-y-3"
          >
            <div
              className="w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-500/35
                flex items-center justify-center shadow-[0_0_24px_rgba(244,63,94,0.2)]"
            >
              <WifiOff className="w-8 h-8 text-rose-400 shrink-0" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-rose-200">
                {!isConnected
                  ? "Agent Offline — Unpair Pending"
                  : "You Are Offline"}
              </p>
              <p className="text-xs text-rose-300/80 max-w-sm leading-relaxed">
                {!isConnected
                  ? "Start the Nexus background service to complete cloud unpairing before pairing again."
                  : "Waiting for an internet connection to finish unpairing this PC from Nexus Cloud. It will complete automatically once connected."}
              </p>
            </div>
          </div>
        ) : (
          <div
            className="flex flex-col items-center justify-center rounded-2xl
              bg-brand/[0.07] border border-brand/25 py-8 px-6 text-center space-y-3"
          >
            <div
              className="w-16 h-16 rounded-2xl bg-brand/15 border border-brand/30
                flex items-center justify-center shadow-[0_0_24px_rgba(168,85,247,0.2)]"
            >
              <Loader2 className="w-8 h-8 text-brand-glow animate-spin shrink-0" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-white">
                Working... Finishing Unpairing
              </p>
              <p className="text-xs text-zinc-400 max-w-sm leading-relaxed">
                Revoking device credentials from your Nexus account before
                returning to pairing.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PendingUnpair;
