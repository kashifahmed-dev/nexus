import { IconCheck, IconCopy, IconReload } from "@tabler/icons-react";
import { useEffect, useState } from "react";

const ParingCodeForm = ({
  pairingCode,
  onRetry,
  errorMsg,
  retryCooldown = 0,
  rateLimitMsg = "",
}: {
  pairingCode: string;
  onRetry: () => Promise<void>;
  errorMsg: string;
  retryCooldown?: number;
  rateLimitMsg?: string;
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
        <div className="mb-4 p-2.5 bg-status-sudo/20 border border-status-sudo/40 rounded-xl text-xs text-status-sudo text-center animate-fade-in">
          {rateLimitMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mb-4 p-2.5 bg-status-offline/20 border border-status-offline/40 rounded-xl text-xs text-status-offline text-center animate-fade-in">
          {errorMsg}
        </div>
      )}
      <p className="text-xs text-[#bdbdbd] font-medium">
        Wanna Join Nexus?
      </p>
      <p className="text-sm font-bold text-brand-glow mb-4">
        Put this Code into the Companion Software
      </p>
      {/* 6 Code Boxes */}
      <div className="flex justify-between gap-1.5 mb-5">
        {String(pairingCode ?? "")
          .padEnd(6, "-")
          .split("")
          .map((char, i) => (
            <div
              key={i}
              className="flex h-12 w-10 items-center justify-center rounded-xl border border-[#484848] bg-[#080808] text-lg font-extrabold tracking-widest text-[#fafafa] shadow-[0_8px_24px_rgba(0,0,0,0.35)] sm:h-14 sm:w-12 sm:text-xl"
            >
              {char}
            </div>
          ))}
      </div>
      {/* Device Name + Copy Button + Retry Button */}
      <div className="flex items-center gap-2 mb-4 w-full">
        <input
          type="text"
          placeholder="Device Name (optional)"
          value={deviceName}
          onChange={(e) => setDeviceName(e.target.value)}
          className="min-h-[44px] min-w-0 flex-1 rounded-[10px] border border-[#3a3a3a] bg-[#090909] px-3 py-2.5 text-xs text-[#f5f5f5] placeholder-[#777] outline-none transition focus:border-[#d4d4d4] focus:shadow-[0_0_0_3px_rgba(255,255,255,0.08)]"
        />
        <button
          type="button"
          onClick={handleCopy}
          disabled={!hasCode}
          className="flex min-h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#414141] bg-[#171717] px-3 py-2.5 text-xs font-semibold text-[#f5f5f5] transition hover:not-disabled:border-[#888] hover:not-disabled:bg-[#262626] active:not-disabled:translate-y-px disabled:cursor-not-allowed disabled:opacity-42"
        >
          {copied ? (
            <IconCheck size={15} className="text-status-online" />
          ) : (
            <IconCopy size={15} />
          )}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
        <button
          type="button"
          disabled={generating || isWaitingInitial || retryCooldown > 0}
          onClick={handleRetry}
          className="flex min-h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#414141] bg-[#171717] px-3 py-2.5 text-xs font-semibold text-[#f5f5f5] transition hover:not-disabled:border-[#888] hover:not-disabled:bg-[#262626] active:not-disabled:translate-y-px disabled:cursor-not-allowed disabled:opacity-42"
        >
          <div
            className={`${generating || isWaitingInitial ? "animate-spin" : ""}`}
          >
            <IconReload size={15} />
          </div>
          <span className="whitespace-nowrap">
            {generating || isWaitingInitial
              ? "Generating..."
              : retryCooldown > 0
                ? `Wait ${retryCooldown}s`
                : "Refresh code"}
          </span>
        </button>
      </div>
      {/* Live Indicator */}
      <div className="flex items-center justify-center gap-2 py-1 text-xs text-[#bdbdbd]">
        <span className="h-2 w-2 rounded-full bg-[#f5f5f5] animate-ping" />
        <span>Waiting for Companion to connect...</span>
      </div>
    </div>
  );
};
export default ParingCodeForm;
