import React, { useState, useRef } from "react";
import {
  Laptop,
  ArrowRight,
  Loader2,
  AlertCircle,
  Play,
  ArrowUpRight,
} from "lucide-react";
import { useNexusStore } from "../store/useNexusStore";

const CODE_LENGTH = 6;

const DeviceUnpaired = () => {
  const deviceName = useNexusStore((state) => state.deviceName);
  const isConnected = useNexusStore((state) => state.isConnected);
  const isCloudConnected = useNexusStore((state) => state.isCloudConnected);
  const isStartingAgent = useNexusStore((state) => state.isStartingAgent);
  const startAgent = useNexusStore((state) => state.startAgent);

  const [code, setCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const digits = Array.from({ length: CODE_LENGTH }, (_, i) => code[i] || "");

  const canPair =
    isConnected &&
    isCloudConnected &&
    !isSubmitting &&
    code.trim().length === CODE_LENGTH;

  const focusBox = (index: number) => {
    const clamped = Math.max(0, Math.min(CODE_LENGTH - 1, index));
    inputRefs.current[clamped]?.focus();
  };

  const handleDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue
      .toUpperCase()
      .replace(/^NX-/i, "")
      .replace(/[^A-Z0-9]/g, "");

    if (!cleaned) return;

    const nextDigits = [...digits];

    // Handles single char or multi-char paste/autofill
    for (let i = 0; i < cleaned.length && index + i < CODE_LENGTH; i++) {
      nextDigits[index + i] = cleaned[i];
    }

    setCode(nextDigits.join(""));
    if (error) setError(null);

    focusBox(index + cleaned.length);
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const nextDigits = [...digits];
      if (nextDigits[index]) {
        nextDigits[index] = "";
        setCode(nextDigits.join(""));
      } else if (index > 0) {
        nextDigits[index - 1] = "";
        setCode(nextDigits.join(""));
        focusBox(index - 1);
      }
      if (error) setError(null);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusBox(index - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (
    index: number,
    e: React.ClipboardEvent<HTMLInputElement>,
  ) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text");
    handleDigitChange(index, pasted);
  };

  const handlePair = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isConnected || !isCloudConnected) return;

    const cleanCode = code.trim().toUpperCase().replace(/^NX-/i, "");
    if (cleanCode.length < CODE_LENGTH) {
      setError("Please enter the 6-digit code");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await window.nexusAPI?.pairWithCode?.(cleanCode);
      const res = typeof result === "string" ? JSON.parse(result) : result;
      if (res?.success) {
        await useNexusStore.getState().fetchCode();
      } else {
        setError(res?.message || "Invalid or expired pairing code");
        setCode("");
        setTimeout(() => focusBox(0), 0);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to connect to agent";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="nx-page flex flex-col w-full max-w-xl mx-auto select-none">
      {/* ── Section Header ── */}
      <div className="mb-5">
        <h1 className="text-base font-semibold text-brand-glow tracking-tight">
          Pair Machine
        </h1>
        <p className="text-xs text-brand/60 mt-0.5">
          Enter the 6-digit code shown on your Nexus Web Dashboard
        </p>
      </div>

      {/* ── Primary Glass Card ── */}
      <div
        className="rounded-2xl bg-brand-surface/80 border border-brand-border
          shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_16px_40px_rgba(0,0,0,0.55)]
          backdrop-blur-xl p-5 space-y-5"
      >
        {/* Device Header Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-11 h-11 rounded-xl bg-brand-card border border-brand-border
                flex items-center justify-center shrink-0
                shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
            >
              <Laptop className="w-5 h-5 text-brand-glow shrink-0" />
            </div>

            <div className="flex flex-col min-w-0">
              <p className="text-sm font-semibold text-brand-glow truncate">
                {deviceName || "Nexus Desktop"}
              </p>
              <p className="text-[11px] font-mono text-brand/60 truncate">
                {!isConnected
                  ? "Starting background companion agent..."
                  : !isCloudConnected
                    ? "Connecting to Nexus Cloud..."
                    : "Ready to link with your account"}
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
                bg-status-offline/10 border border-status-offline/30 text-status-offline hover:bg-status-offline/20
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
                bg-status-sudo/10 border border-status-sudo/30 text-status-sudo shrink-0"
            >
              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              CONNECTING
            </span>
          ) : (
            <span
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide
                bg-status-sudo/10 border border-status-sudo/30 text-status-sudo shrink-0"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-status-sudo animate-pulse shrink-0" />
              UNPAIRED
            </span>
          )}
        </div>

        <div className="border-t border-brand-border/80" />

        {/* ── 6-Box Code Input Form ── */}
        <form onSubmit={handlePair} className="flex flex-col gap-3.5">
          <div
            className="grid grid-cols-6 gap-2 sm:gap-2.5"
            aria-label="6-digit pairing code"
          >
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="text"
                autoComplete="one-time-code"
                autoFocus={idx === 0}
                maxLength={CODE_LENGTH}
                value={digit}
                disabled={isSubmitting || !isConnected}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onPaste={(e) => handlePaste(idx, e)}
                onFocus={(e) => e.currentTarget.select()}
                aria-label={`Pairing code character ${idx + 1}`}
                className="w-full h-13 sm:h-14 bg-brand-base border border-brand-border rounded-xl
                  text-center text-xl sm:text-2xl font-mono font-bold text-brand-glow uppercase
                  outline-none focus:border-brand focus:bg-brand-card focus:ring-4 focus:ring-brand/15
                  transition-all disabled:opacity-50"
              />
            ))}
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-status-offline/10 border border-status-offline/25 text-xs text-status-offline">
              <AlertCircle className="w-4 h-4 shrink-0 text-status-offline" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="submit"
              disabled={!canPair}
              className="flex-1 flex items-center justify-center gap-2 h-10 px-4 rounded-xl
      bg-brand hover:bg-brand-hover active:bg-brand-glow text-brand-base font-semibold text-sm transition-colors
      border border-transparent shadow-sm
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

            <button
              type="button"
              title="Open Nexus Web Dashboard"
              onClick={() =>
                window.open("https://nexuspcai.vercel.app", "_blank")
              }
              className="shrink-0 inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl
      bg-brand-card border border-brand-border text-xs font-medium text-brand
      hover:bg-brand-overlay hover:text-brand-hover hover:border-brand/30 transition-colors cursor-pointer"
            >
              <span>Web Dashboard</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-brand/70" />
            </button>
          </div>

          <p className="text-[11px] text-center text-brand/45">
            Generate a pairing code from your Nexus Web Dashboard
          </p>
        </form>
      </div>
    </div>
  );
};

export default DeviceUnpaired;
