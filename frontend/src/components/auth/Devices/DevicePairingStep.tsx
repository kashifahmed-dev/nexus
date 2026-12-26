import { IconCheck, IconCopy, IconReload } from "@tabler/icons-react";
import { useEffect, useState } from "react";

const ParingCodeForm = ({
  pairingCode,
  onRetry,
  errorMsg,
  retryCooldown = 0,
  rateLimitMsg = "",
  variant = "onboarding",
}: {
  pairingCode: string;
  onRetry: () => Promise<void>;
  errorMsg: string;
  retryCooldown?: number;
  rateLimitMsg?: string;
  variant?: "onboarding" | "add";
}) => {
  const [deviceName, setDeviceName] = useState("");
  const [copied, setCopied] = useState(false);
  const hasCode =
    typeof pairingCode === "string" &&
    pairingCode.length > 0 &&
    !pairingCode.includes("-");
  const [generating, setGenerating] = useState(false);
  const [initialWaitDone, setInitialWaitDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setInitialWaitDone(true), 2000);
    return () => clearTimeout(timer);
  }, []);

  const isWaitingInitial = !hasCode && !initialWaitDone;

  const handleCopy = () => {
    if (pairingCode.includes("-")) return;
    navigator.clipboard.writeText(pairingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRetry = async () => {
    if (generating || retryCooldown > 0) return;
    setGenerating(true);
    await onRetry();
    setGenerating(false);
  };

  return (
    <div className="w-full">
      {rateLimitMsg && (
        <div className="mb-5 rounded-lg bg-status-sudo/10 px-3.5 py-2.5 text-center text-xs text-status-sudo">
          {rateLimitMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mb-5 rounded-lg bg-status-offline/10 px-3.5 py-2.5 text-center text-xs text-status-offline">
          {errorMsg}
        </div>
      )}

      <div className="mb-6">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-brand-glow/50 uppercase">
          {variant === "onboarding" ? "Step 2 · Pair your PC" : "Pairing Code"}
        </p>
        <p className="mt-1.5 text-sm text-brand-glow/80">
          Enter this 6-character code inside the Nexus Companion app.
        </p>
      </div>

      {/* 6 Code Slots — open, minimal bottom-accent styling */}
      <div className="mb-7 grid grid-cols-6 gap-2 sm:gap-3">
        {String(pairingCode ?? "")
          .padEnd(6, "-")
          .split("")
          .map((char, i) => (
            <div
              key={i}
              className="flex h-14 items-center justify-center rounded-xl border border-brand-glow/12 bg-brand-glow/[0.03] font-mono text-2xl font-semibold tracking-wider text-brand-glow transition-colors sm:h-16 sm:text-3xl"
            >
              {char}
            </div>
          ))}
      </div>

      {/* Device Name + Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="text"
          placeholder="Device name (optional)"
          value={deviceName}
          onChange={(e) => setDeviceName(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-xl border border-brand-glow/12 bg-transparent px-3.5 text-sm text-brand-glow placeholder:text-brand-glow/35 outline-none transition focus:border-brand-glow/40 focus:bg-brand-glow/[0.03]"
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!hasCode}
            className="flex h-11 flex-1 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand-glow px-4 text-xs font-semibold text-brand-base transition hover:bg-brand-glow/85 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
          >
            {copied ? (
              <IconCheck size={15} />
            ) : (
              <IconCopy size={15} />
            )}
            <span>{copied ? "Copied" : "Copy code"}</span>
          </button>
          <button
            type="button"
            disabled={generating || isWaitingInitial || retryCooldown > 0}
            onClick={handleRetry}
            className="flex h-11 flex-1 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-brand-glow/15 px-3.5 text-xs font-medium text-brand-glow/80 transition hover:border-brand-glow/35 hover:text-brand-glow disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
          >
            <IconReload
              size={15}
              className={generating || isWaitingInitial ? "animate-spin" : ""}
            />
            <span className="whitespace-nowrap">
              {generating || isWaitingInitial
                ? "Generating..."
                : retryCooldown > 0
                  ? `Wait ${retryCooldown}s`
                  : "Refresh"}
            </span>
          </button>
        </div>
      </div>

      {/* Live Waiting Indicator */}
      <div className="mt-6 flex items-center gap-2.5 text-xs text-brand-glow/55">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-status-online opacity-70" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-status-online" />
        </span>
        <span>Waiting for Companion to connect...</span>
      </div>
    </div>
  );
};

export default ParingCodeForm;
