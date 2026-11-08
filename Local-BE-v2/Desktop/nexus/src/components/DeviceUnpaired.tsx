import React, { useState } from "react";
import { Laptop, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import { useNexusStore } from "../store/useNexusStore";

const DeviceUnpaired = () => {
  const deviceName = useNexusStore((state) => state.deviceName);
  const [code, setCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePair = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanCode = code.trim().toUpperCase().replace(/^NX-/i, "");
    if (!cleanCode) {
      setError("Please enter the 6-digit code");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // 🚀 Send code to C# companion via Named Pipe IPC
      const result = await (window as any).nexusAPI?.pairWithCode?.(cleanCode);
      const res = typeof result === "string" ? JSON.parse(result) : result;
      if (res?.success) {
        // Instantly tell the store to update so UI flips to Paired view!
        await useNexusStore.getState().fetchCode();
      } else {
        setError(res?.message || "Invalid or expired pairing code");
        setCode("");
      }
    } catch (err: any) {
      setError(err?.message || "Failed to connect to agent");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col w-full h-full max-w-xl mx-auto select-none">
      {/* ── Section Title ── */}
      <div className="mb-4">
        <h1 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
          Pair Machine
        </h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          Enter the 6-digit code shown on your Nexus Web Dashboard
        </p>
      </div>

      {/* ── Primary Glass Card ── */}
      <div
        className="rounded-2xl bg-brand-surface/70 border border-brand-border/40
        shadow-[0_8px_30px_rgba(0,0,0,0.5)] backdrop-blur-xl p-5 space-y-5"
      >
        {/* Device Header Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-11 h-11 rounded-xl bg-brand/10 border border-brand-border/40
              flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(168,85,247,0.15)]"
            >
              <Laptop className="w-5 h-5 text-brand-hover shrink-0" />
            </div>

            <div className="flex flex-col min-w-0">
              <p className="text-sm font-bold text-white truncate">
                {deviceName || "Nexus Desktop"}
              </p>
              <p className="text-[11px] font-mono text-zinc-400 truncate">
                Ready to link with your account
              </p>
            </div>
          </div>

          <span
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold
            bg-amber-500/10 border border-amber-500/30 text-amber-300 shrink-0"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
            UNPAIRED
          </span>
        </div>

        <div className="border-t border-brand-border/20" />

        {/* ── Code Input Form ── */}
        <form onSubmit={handlePair} className="flex flex-col gap-3">
          <div className="relative flex items-center">
            <input
              type="text"
              autoFocus
              maxLength={8}
              value={code}
              disabled={isSubmitting}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                if (error) setError(null);
              }}
              max={6}
              placeholder="ENTER CODE"
              className="w-full bg-brand-base/80 border border-brand-border/60 rounded-xl px-4 py-3.5
                text-center text-2xl font-mono font-bold tracking-[0.35em] text-white placeholder:text-zinc-600
                placeholder:tracking-normal placeholder:text-base outline-none focus:border-brand-hover
                focus:ring-2 focus:ring-brand/30 transition-all disabled:opacity-50"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !code.trim()}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl
              bg-brand hover:bg-brand-hover text-white font-semibold text-sm transition-all
              shadow-[0_0_20px_rgba(168,85,247,0.3)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Linking Machine...</span>
              </>
            ) : (
              <>
                <span>Pair Machine</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default DeviceUnpaired;
