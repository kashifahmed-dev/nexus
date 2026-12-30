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
    <div className="nx-page flex flex-col justify-center flex-1 w-full max-w-[540px] mx-auto py-4 select-none">
      {/* ── Eyebrow + Heading (mirrors web "Add another device") ── */}
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
          Devices
        </p>
        <h1 className="text-[32px] leading-[1.12] font-bold tracking-tight text-white mt-2">
          Pair this PC
        </h1>
        <p className="text-[13px] text-zinc-400 mt-2">
          Enter the 6-character code shown on your Nexus web dashboard.
        </p>
      </div>

      {/* ── 6-Box Code Input Form (open canvas, no outer box!) ── */}
      <form onSubmit={handlePair} className="mt-7 flex flex-col gap-5">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
            Pairing code
          </p>
          <p className="text-[12px] text-zinc-400 mt-1">
            {deviceName || "Nexus Desktop"} · one-time link code
          </p>

          <div
            className="grid grid-cols-6 gap-2.5 mt-4"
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
                className="w-full h-14 bg-white/[0.02] border border-white/[0.1] rounded-xl
                  text-center text-2xl font-mono font-bold text-white uppercase
                  outline-none focus:border-white/35 focus:bg-white/[0.05]
                  transition-colors disabled:opacity-40"
              />
            ))}
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-xs text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center gap-2.5">
          <button
            type="submit"
            disabled={!canPair}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg
              bg-white hover:bg-zinc-200 text-[#090909] font-semibold text-xs transition-colors
              disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>Linking...</span>
              </>
            ) : !isConnected ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>Starting agent...</span>
              </>
            ) : !isCloudConnected ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>Connecting...</span>
              </>
            ) : (
              <>
                <span>Pair this PC</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </>
            )}
          </button>

          {!isConnected ? (
            <button
              type="button"
              disabled={isStartingAgent}
              onClick={() => void startAgent()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg
                bg-transparent border border-white/[0.1] text-xs font-medium text-zinc-300
                hover:bg-white/[0.05] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {isStartingAgent ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Play className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Start agent</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                window.open("https://nexuspcai.vercel.app/devices/add", "_blank")
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg
                bg-transparent border border-white/[0.1] text-xs font-medium text-zinc-300
                hover:bg-white/[0.05] hover:text-white transition-colors cursor-pointer"
            >
              <span>Get code</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-zinc-500" />
            </button>
          )}
        </div>
      </form>

      {/* ── Live Status Line ── */}
      <div className="mt-5 flex items-center gap-2 text-xs text-zinc-400">
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${
            !isConnected
              ? "bg-rose-500"
              : !isCloudConnected
                ? "bg-amber-400 animate-pulse"
                : "bg-emerald-400"
          }`}
        />
        <span>
          {!isConnected
            ? "Companion agent offline"
            : !isCloudConnected
              ? "Connecting to Nexus Cloud..."
              : "Ready to pair with your account"}
        </span>
      </div>

      {/* ── Hairline Footer ── */}
      <div className="mt-7 pt-5 border-t border-white/[0.06] text-[11px] text-zinc-500">
        Generate a pairing code from{" "}
        <button
          type="button"
          onClick={() =>
            window.open("https://nexuspcai.vercel.app/devices/add", "_blank")
          }
          className="text-zinc-300 hover:text-white underline underline-offset-2 transition-colors cursor-pointer"
        >
          Devices → Add another device
        </button>{" "}
        on the web.
      </div>
    </div>
  );
};

export default DeviceUnpaired;
