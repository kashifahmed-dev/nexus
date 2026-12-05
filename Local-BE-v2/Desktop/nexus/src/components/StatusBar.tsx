import React from "react";
import { Wifi, ShieldCheck, ShieldAlert } from "lucide-react";
import { useNexusStore } from "../store/useNexusStore";

const StatusBar = () => {
  const isConnected = useNexusStore((state) => state.isConnected);
  const isCloudConnected = useNexusStore((state) => state.isCloudConnected);
  const isServiceEnabled = useNexusStore((state) => state.isServiceEnabled);
  const ipAddress = useNexusStore((state) => state.ipAddress);
  const isAdmin = useNexusStore((state) => state.isAdmin);
  const version = "v3.1.0";

  return (
    <footer className="flex items-center justify-between px-4 h-7 border-t border-brand-border/20 bg-brand-surface/40 shrink-0 select-none">
      {/* Left: Connection Status */}
      <div className="flex items-center gap-1.5">
        {!isConnected ? (
          <>
            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
            <span className="text-[10px] font-medium text-rose-400">
              Agent Offline
            </span>
          </>
        ) : !isServiceEnabled ? (
          <>
            <span className="w-2 h-2 rounded-full bg-zinc-500 shrink-0" />
            <span className="text-[10px] font-medium text-zinc-400">
              Service Paused
            </span>
          </>
        ) : !isCloudConnected ? (
          <>
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
            <span className="text-[10px] font-medium text-amber-300">
              Connecting to Cloud...
            </span>
          </>
        ) : (
          <>
            <Wifi className="w-3 h-3 text-emerald-400 shrink-0" />
            <span className="text-[10px] font-medium text-emerald-400">
              Connected to Cloud
            </span>
          </>
        )}
      </div>

      {/* Center: IP Address */}
      <span className="text-[10px] font-mono text-zinc-500">
        {isConnected ? ipAddress : "---.---.---.---"}
      </span>

      {/* Right: Version + Elevation */}
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-mono text-zinc-500">{version}</span>
        {isConnected &&
          (isAdmin ? (
            <div className="flex items-center gap-1 text-[10px] text-brand-glow font-medium">
              <ShieldCheck className="w-3 h-3 shrink-0" />
              Admin
            </div>
          ) : (
            <div className="flex items-center gap-1 text-[10px] text-amber-400 font-medium">
              <ShieldAlert className="w-3 h-3 shrink-0" />
              Standard
            </div>
          ))}
      </div>
    </footer>
  );
};

export default StatusBar;
