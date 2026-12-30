import React from "react";
import { Loader2, Play } from "lucide-react";
import { useNexusStore } from "../store/useNexusStore";

const PendingUnpair = () => {
  const deviceName = useNexusStore((state) => state.deviceName);
  const isConnected = useNexusStore((state) => state.isConnected);
  const isCloudConnected = useNexusStore((state) => state.isCloudConnected);
  const isStartingAgent = useNexusStore((state) => state.isStartingAgent);
  const startAgent = useNexusStore((state) => state.startAgent);

  const isOffline = !isConnected || !isCloudConnected;

  return (
    <div className="nx-page flex flex-col justify-center flex-1 w-full max-w-[540px] mx-auto py-4 select-none">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
          {deviceName || "NEXUS DESKTOP"}
        </p>
        <h1 className="text-[32px] leading-[1.12] font-bold tracking-tight text-white mt-2">
          {isOffline ? "Unpair pending" : "Finishing unpair"}
        </h1>
        <p className="text-[13px] text-zinc-400 mt-2 leading-relaxed">
          {!isConnected
            ? "Start the Nexus background service to complete cloud unpairing before pairing again."
            : !isCloudConnected
              ? "Waiting for an internet connection to finish removing this PC from your account."
              : "Revoking device credentials from your Nexus account before returning to pairing."}
        </p>
      </div>

      <div className="mt-6 flex items-center gap-2 text-xs text-zinc-400">
        {isOffline ? (
          <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
        ) : (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-300 shrink-0" />
        )}
        <span>
          {!isConnected
            ? "Companion agent offline"
            : !isCloudConnected
              ? "Waiting for internet connection..."
              : "Syncing removal with Nexus Cloud..."}
        </span>
      </div>

      {!isConnected && (
        <div className="mt-6">
          <button
            type="button"
            disabled={isStartingAgent}
            onClick={() => void startAgent()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#090909] text-xs font-semibold hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            {isStartingAgent ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Starting...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Start agent</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default PendingUnpair;
