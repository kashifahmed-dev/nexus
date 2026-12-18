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
      <p className="text-xs text-purple-200/70 font-medium">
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
              className="w-10 h-12 sm:w-12 sm:h-14 bg-brand-glow/10 border border-brand-glow/20 rounded-lg sm:rounded-xl flex items-center justify-center text-lg sm:text-xl font-extrabold tracking-widest text-brand-glow shadow-inner"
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
          className="min-w-0 flex-1 bg-brand-base/30 border border-brand-glow/15 rounded-xl px-3 py-2.5 text-xs text-brand-glow placeholder-purple-300/40 outline-none focus:border-purple-300 transition"
        />
        <button
          type="button"
          onClick={handleCopy}
          disabled={!hasCode}
          className="shrink-0 bg-brand-base/40 hover:bg-brand-base/60 border border-brand-glow/15 text-brand-glow px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-brand-base/40 disabled:border-brand-glow/15"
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
          className={`shrink-0 bg-brand-base/40 hover:bg-brand-base/60 border border-brand-glow/15 text-brand-glow px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed `}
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
      <div className="flex items-center justify-center gap-2 py-1 text-xs text-purple-200/60">
        <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping" />
        <span>Waiting for Companion to connect...</span>
      </div>
    </div>
  );
};
export default ParingCodeForm;
