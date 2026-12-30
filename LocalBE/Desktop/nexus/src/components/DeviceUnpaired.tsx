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
    <div className="nx-page flex flex-col justify-center flex-1 w-full max-w-[560px] mx-auto py-4 select-none">
      {/* ── Bold Minimal Hero Header ── */}
      <div className="mb-7">
        <h1 className="text-[34px] leading-[1.1] font-bold tracking-tight text-white">
          Connect this PC.
        </h1>
        <p className="text-[14px] text-zinc-400 mt-2.5">
          Enter the 6-digit pairing code shown on your Nexus web dashboard.
        </p>
      </div>

      {/* ── Primary Matte Card ── */}
      <div className="rounded-2xl bg-[#18181b] border border-white/[0.08] p-6 space-y-6">
        {/* Device Header Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-white/[0.07] flex items-center justify-center shrink-0">
              <Laptop className="w-5 h-5 text-zinc-300 shrink-0" />
            </div>

            <div className="flex flex-col min-w-0">
              <p className="text-[15px] font-semibold text-white truncate">
                {deviceName || "Nexus Desktop"}
              </p>
              <p className="text-xs text-zinc-500 truncate mt-0.5">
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
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium
                bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20
                shrink-0 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isStartingAgent ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                  Starting...
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 shrink-0" />
                  Start Agent
                </>
              )}
            </button>
          ) : !isCloudConnected ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-amber-500/10 border border-amber-500/20 text-amber-300 shrink-0">
              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              Connecting
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-white/[0.05] border border-white/[0.08] text-zinc-300 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
              Unpaired
            </span>
          )}
        </div>

        <div className="border-t border-white/[0.06]" />

        {/* ── 6-Box Code Input Form ── */}
        <form onSubmit={handlePair} className="flex flex-col gap-4">
          <div
            className="grid grid-cols-6 gap-2.5"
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
                className="w-full h-14 bg-[#111113] border border-white/[0.08] rounded-xl
                  text-center text-2xl font-mono font-bold text-white uppercase
                  outline-none focus:border-white/30 focus:bg-[#141417]
                  transition-colors disabled:opacity-40"
              />
            ))}
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={!canPair}
              className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl
                bg-white hover:bg-zinc-200 text-[#111113] font-semibold text-sm transition-colors
                disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Linking...</span>
                </>
              ) : !isConnected ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Starting Agent...</span>
                </>
              ) : !isCloudConnected ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Connecting...</span>
                </>
              ) : (
                <>
                  <span>Pair this PC</span>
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
                bg-white/[0.06] border border-white/[0.1] text-xs font-medium text-zinc-200
                hover:bg-white/[0.1] transition-colors cursor-pointer"
            >
              <span>Get Code</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
            </button>
          </div>
        </form>
      </div>

      <p className="mt-5 text-xs text-zinc-500">
        Generate a one-time pairing code from Devices in your Nexus web dashboard.
      </p>
    </div>
  );
};

export default DeviceUnpaired;
