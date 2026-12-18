import React, { useState } from 'react';
import { Laptop, ArrowRight, Loader2, AlertCircle, Play } from 'lucide-react';
import { useNexusStore } from '../store/useNexusStore';

const DeviceUnpaired = () => {
  const deviceName = useNexusStore((state) => state.deviceName);
  const isConnected = useNexusStore((state) => state.isConnected);
  const isCloudConnected = useNexusStore((state) => state.isCloudConnected);
  const isStartingAgent = useNexusStore((state) => state.isStartingAgent);
  const startAgent = useNexusStore((state) => state.startAgent);

  const [code, setCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canPair =
    isConnected && isCloudConnected && !isSubmitting && Boolean(code.trim());

  const handlePair = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isConnected || !isCloudConnected) return;

    const cleanCode = code.trim().toUpperCase().replace(/^NX-/i, '');
    if (!cleanCode) {
      setError('Please enter the 6-digit code');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await window.nexusAPI?.pairWithCode?.(cleanCode);
      const res = typeof result === 'string' ? JSON.parse(result) : result;
      if (res?.success) {
        await useNexusStore.getState().fetchCode();
      } else {
        setError(res?.message || 'Invalid or expired pairing code');
        setCode('');
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Failed to connect to agent';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="nx-page flex flex-col w-full max-w-xl mx-auto select-none">
      {/* ── Section Header ── */}
      <div className="mb-5">
        <h1 className="text-base font-semibold text-white tracking-tight">
          Pair Machine
        </h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          Enter the 6-digit code shown on your Nexus Web Dashboard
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
                {deviceName || 'Nexus Desktop'}
              </p>
              <p className="text-[11px] font-mono text-zinc-400 truncate">
                {!isConnected
                  ? 'Starting background companion agent...'
                  : !isCloudConnected
                    ? 'Connecting to Nexus Cloud...'
                    : 'Ready to link with your account'}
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
          ) : !isCloudConnected ? (
            <span
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide
                bg-amber-500/10 border border-amber-500/30 text-amber-300 shrink-0"
            >
              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              CONNECTING
            </span>
          ) : (
            <span
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide
                bg-amber-500/10 border border-amber-500/30 text-amber-300 shrink-0"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
              UNPAIRED
            </span>
          )}
        </div>

        <div className="border-t border-white/[0.06]" />

        {/* ── Code Input Form ── */}
        <form onSubmit={handlePair} className="flex flex-col gap-3">
          <input
            type="text"
            autoFocus
            maxLength={8}
            value={code}
            disabled={isSubmitting || !isConnected}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              if (error) setError(null);
            }}
            placeholder="ENTER CODE"
            className="w-full bg-[#090714] border border-white/[0.1] rounded-xl px-4 py-3.5
              text-center text-2xl font-mono font-bold tracking-[0.35em] text-white placeholder:text-zinc-600
              placeholder:tracking-normal placeholder:text-sm placeholder:font-sans placeholder:font-medium
              outline-none focus:border-brand/70 focus:ring-4 focus:ring-brand/15 transition-all disabled:opacity-50"
          />

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!canPair}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl
              bg-brand hover:bg-brand-hover text-white font-semibold text-sm transition-colors
              shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_0_20px_rgba(168,85,247,0.28)]
              disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Linking Machine...</span>
              </>
            ) : !isConnected ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Starting Nexus Agent...</span>
              </>
            ) : !isCloudConnected ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Connecting to Cloud...</span>
              </>
            ) : (
              <>
                <span>Pair Machine</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-zinc-500">
            Generate a pairing code from your Nexus Web Dashboard
          </p>
        </form>
      </div>
    </div>
  );
};

export default DeviceUnpaired;
