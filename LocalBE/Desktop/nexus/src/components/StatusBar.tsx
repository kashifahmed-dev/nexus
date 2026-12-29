import React from "react";
import { Wifi, ShieldCheck, ShieldAlert } from "lucide-react";
import { useNexusStore } from "../store/useNexusStore";

const StatusBar = () => {
  const isConnected = useNexusStore((state) => state.isConnected);
  const isCloudConnected = useNexusStore((state) => state.isCloudConnected);
  const isServiceEnabled = useNexusStore((state) => state.isServiceEnabled);
  const ipAddress = useNexusStore((state) => state.ipAddress);
  const isAdmin = useNexusStore((state) => state.isAdmin);
  const version = useNexusStore.getState().version;

  return (
    <footer className="nx-statusbar flex items-center justify-between px-5 h-8 border-t border-white/6 bg-brand-surface/90 shrink-0 select-none">
      {/* Left: Connection Status */}
      <div className="flex items-center gap-2">
        {!isConnected ? (
          <>
            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
            <span className="text-[11px] font-medium text-rose-400">
              Agent Offline
            </span>
          </>
        ) : !isServiceEnabled ? (
          <>
            <span className="w-2 h-2 rounded-full bg-zinc-500 shrink-0" />
            <span className="text-[11px] font-medium text-zinc-400">
              Service Paused
            </span>
          </>
        ) : !isCloudConnected ? (
          <>
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
            <span className="text-[11px] font-medium text-amber-300">
              Connecting to Cloud...
            </span>
          </>
        ) : (
          <>
            <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="text-[11px] font-medium text-emerald-400">
              Connected to Cloud
            </span>
          </>
        )}
      </div>

      {/* Center: Local IP */}
      <span className="text-[11px] font-mono text-zinc-500">
        {isConnected ? ipAddress : "---.---.---.---"}
      </span>

      {/* Right: Version + Elevation Pill */}
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-mono text-zinc-500">{version}</span>
        {isConnected &&
          (isAdmin ? (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-brand/15 border border-brand/30 text-[10px] text-brand-glow font-medium">
              <ShieldCheck className="w-3 h-3 shrink-0" />
              Admin
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-[10px] text-amber-300 font-medium">
              <ShieldAlert className="w-3 h-3 shrink-0" />
              Standard
            </span>
          ))}
      </div>
    </footer>
  );
};

export default StatusBar;
