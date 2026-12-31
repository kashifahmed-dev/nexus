import React, { useEffect, useState } from "react";
import { Play, Loader2, Lock, Unlock, AlertCircle } from "lucide-react";
import { useNexusStore } from "../store/useNexusStore";
import { UpdateStatus } from "../Types";

const TOTAL_TOOLS = 11;

const formatLockRemaining = (
  expiresAt: number | null,
  remainingSeconds: number,
): string => {
  const secs = expiresAt
    ? Math.max(0, Math.floor((expiresAt - Date.now()) / 1000))
    : Math.max(0, Math.floor(remainingSeconds));
  if (secs <= 0) return "";
  const mins = Math.ceil(secs / 60);
  if (mins < 60) return `${mins}m left`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m left` : `${hrs}h left`;
};

const Paired = () => {
  const deviceName = useNexusStore((s) => s.deviceName);
  const isCloudConnected = useNexusStore((s) => s.isCloudConnected);
  const isConnected = useNexusStore((s) => s.isConnected);
  const isServiceEnabled = useNexusStore((s) => s.isServiceEnabled);
  const isTogglingService = useNexusStore((s) => s.isTogglingService);
  const isServiceCooldown = useNexusStore((s) => s.isServiceCooldown);
  const toggleService = useNexusStore((s) => s.toggleService);
  const sudoStatus = useNexusStore((s) => s.sudoStatus);
  const lockDevice = useNexusStore((s) => s.lockDevice);
  const isLockingDevice = useNexusStore((s) => s.isLockingDevice);
  const unlockDevice = useNexusStore((s) => s.unlockDevice);
  const cancelUnlock = useNexusStore((s) => s.cancelUnlock);
  const isUnlockingDevice = useNexusStore((s) => s.isUnlockingDevice);
  const disabledTools = useNexusStore((s) => s.disabledTools);
  const isAdmin = useNexusStore((s) => s.isAdmin);
  const startAgent = useNexusStore((s) => s.startAgent);
  const isStartingAgent = useNexusStore((s) => s.isStartingAgent);
  const version = useNexusStore((s) => s.version);

  const [showPinInput, setShowPinInput] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [isHoveringLockBtn, setIsHoveringLockBtn] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>({
    state: "idle",
  });

  useEffect(() => {
    void window.nexusAPI?.getUpdateStatus?.().then((s) => {
      if (s) setUpdateStatus(s);
    });
    const unsub = window.nexusAPI?.onUpdateStatus?.((s) => setUpdateStatus(s));
    return () => {
      unsub?.();
    };
  }, []);

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = pin.trim();
    if (!trimmed) {
      setPinError("Enter your device PIN");
      return;
    }
    setPinError(null);
    const res = await unlockDevice(trimmed);
    if (res.cancelled) return;
    if (res.success) {
      setPin("");
      setShowPinInput(false);
    } else {
      setPinError(res.msg || "Invalid PIN");
      setPin("");
    }
  };

  const isToggleDisabled =
    !isConnected || isTogglingService || isServiceCooldown;
  const isUnlocked = Boolean(sudoStatus?.isUnlocked);
  const lockRemaining = isUnlocked
    ? formatLockRemaining(sudoStatus.expiresAt, sudoStatus.remainingSeconds)
    : "";
  const enabledCount = Math.max(0, TOTAL_TOOLS - disabledTools.length);

  const hero = !isConnected
    ? {
        title: "Agent is offline",
        subtitle:
          "Start the background service to reconnect this PC with your Nexus account.",
        dot: "bg-rose-500",
        statusLine: "Companion process not running",
      }
    : !isServiceEnabled
      ? {
          title: "Service paused",
          subtitle:
            "Command execution is suspended on this PC until you turn it back on.",
          dot: "bg-zinc-400",
          statusLine: "Paused locally · no commands accepted",
        }
      : isCloudConnected
        ? {
            title: "Ready to assist",
            subtitle:
              "This PC is linked with your account and quietly waiting for commands.",
            dot: "bg-emerald-400",
            statusLine: "Connected to Nexus Cloud",
          }
        : {
            title: "Connecting...",
            subtitle:
              "The companion agent is running and establishing a secure cloud link.",
            dot: "bg-amber-400 animate-pulse",
            statusLine: "Reconnecting to Nexus Cloud...",
          };

  const deviceSettingsUrl = sudoStatus?.deviceId
    ? `https://nexuspcai.vercel.app/devices/${sudoStatus.deviceId}`
    : "https://nexuspcai.vercel.app/devices";

  return (
    <div className="nx-page flex flex-col justify-center flex-1 w-full max-w-[540px] mx-auto py-4 select-none">
      {/* ── Eyebrow + Heading (matches web frontend) ── */}
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
          {deviceName || "NEXUS DESKTOP"}
        </p>
        <h1 className="text-[32px] leading-[1.12] font-bold tracking-tight text-white mt-2">
          {hero.title}
        </h1>
        <p className="text-[13px] text-zinc-400 mt-2 leading-relaxed">
          {hero.subtitle}
        </p>
      </div>

      {/* ── Primary Actions (state-aware Lock / Unlock) ── */}
      <div className="mt-6 flex items-center gap-2.5">
        {!isConnected ? (
          <button
            type="button"
            disabled={isStartingAgent}
            onClick={() => void startAgent()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#090909] text-xs font-semibold hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
        ) : isUnlocked ? (
          <button
            type="button"
            disabled={isLockingDevice}
            title="Session is currently unlocked — click to lock"
            onMouseEnter={() => setIsHoveringLockBtn(true)}
            onMouseLeave={() => setIsHoveringLockBtn(false)}
            onClick={() => {
              setIsHoveringLockBtn(false);
              void lockDevice();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed bg-amber-500/15 border-amber-500/35 text-amber-200 hover:bg-rose-500/15 hover:border-rose-500/35 hover:text-rose-200 min-w-[122px] justify-center"
          >
            {isLockingDevice ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Locking...</span>
              </>
            ) : isHoveringLockBtn ? (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>Lock now</span>
              </>
            ) : (
              <>
                <Unlock className="w-3.5 h-3.5" />
                <span>Unlocked</span>
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            title="Session is currently locked — click to unlock with your PIN"
            onMouseEnter={() => setIsHoveringLockBtn(true)}
            onMouseLeave={() => setIsHoveringLockBtn(false)}
            onClick={() => {
              setShowPinInput((v) => !v);
              setPinError(null);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer bg-white/[0.06] border-white/[0.12] text-zinc-200 hover:bg-white hover:text-[#090909] hover:border-white min-w-[122px] justify-center"
          >
            {isHoveringLockBtn || showPinInput ? (
              <>
                <Unlock className="w-3.5 h-3.5" />
                <span>Unlock</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>Locked</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => window.open(deviceSettingsUrl, "_blank")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-transparent border border-white/[0.1] text-zinc-300 text-xs font-medium hover:bg-white/[0.05] hover:text-white transition-colors cursor-pointer"
        >
          <span>Device settings</span>
        </button>
      </div>

      {/* ── Inline PIN Unlock Input (open theme, no modal) ── */}
      {isConnected && !isUnlocked && showPinInput && (
        <form
          onSubmit={handleUnlockSubmit}
          className="mt-4 flex flex-col gap-2"
        >
          <div className="flex items-center gap-2">
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              disabled={isUnlockingDevice}
              onChange={(e) => {
                setPin(e.target.value);
                if (pinError) setPinError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setShowPinInput(false);
                  setPin("");
                  setPinError(null);
                }
              }}
              placeholder="Enter device PIN"
              className="w-44 h-9 px-3 rounded-lg bg-white/[0.03] border border-white/[0.12] text-xs font-mono text-white placeholder:text-zinc-500 outline-none focus:border-white/35 transition-colors disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isUnlockingDevice || !pin.trim()}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-white text-[#090909] text-xs font-semibold hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isUnlockingDevice ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Unlocking...</span>
                </>
              ) : (
                <span>Confirm</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                if (isUnlockingDevice) {
                  cancelUnlock();
                }
                setShowPinInput(false);
                setPin("");
                setPinError(null);
              }}
              className="h-9 px-2.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
          {pinError && (
            <div className="flex items-center gap-1.5 text-xs text-rose-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{pinError}</span>
            </div>
          )}
        </form>
      )}

      {/* ── Live Status Line ── */}
      <div className="mt-5 flex items-center gap-2 text-xs text-zinc-400">
        <span className={`w-2 h-2 rounded-full shrink-0 ${hero.dot}`} />
        <span>{hero.statusLine}</span>
      </div>

      {/* ── Hairline Divider ── */}
      <div className="my-7 border-t border-white/[0.07]" />

      {/* ── Flat, Non-Boxy Control & Status Rows ── */}
      <div className="space-y-5">
        {/* Service Toggle */}
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
              Background Service
            </p>
            <p className="text-[13px] text-zinc-200 mt-1">
              {!isConnected
                ? "Start the agent to manage execution"
                : isTogglingService
                  ? "Updating service status..."
                  : isServiceEnabled
                    ? "Accepting commands from Nexus"
                    : "Suspended — all commands blocked"}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isServiceEnabled}
            aria-label="Toggle Nexus background service"
            disabled={isToggleDisabled}
            onClick={toggleService}
            className={`nx-switch relative inline-flex h-6 w-11 shrink-0 rounded-full ${
              isToggleDisabled
                ? "opacity-40 cursor-not-allowed"
                : "cursor-pointer"
            }`}
          >
            <span className="nx-switch-thumb" />
          </button>
        </div>

        {/* Inline Metrics Strip (no boxes!) */}
        <div className="grid grid-cols-4 gap-4 pt-2">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">
              Cloud
            </p>
            <p className="text-[13px] font-medium text-zinc-200 mt-1">
              {!isConnected ? "Offline" : isCloudConnected ? "Live" : "Syncing"}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">
              Session
            </p>
            <p
              className={`text-[13px] font-medium mt-1 ${
                isUnlocked ? "text-amber-300" : "text-zinc-200"
              }`}
            >
              {isUnlocked ? lockRemaining || "Unlocked" : "Locked"}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">
              Tools
            </p>
            <p className="text-[13px] font-medium text-zinc-200 mt-1">
              {enabledCount} / {TOTAL_TOOLS} on
            </p>
          </div>

          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">
              Mode
            </p>
            <p className="text-[13px] font-medium text-zinc-200 mt-1">
              {!isConnected ? "—" : isAdmin ? "Admin" : "Standard"}
            </p>
          </div>
        </div>

        {disabledTools.length > 0 && (
          <p className="text-[11px] text-zinc-500">
            Disabled tools:{" "}
            <span className="font-mono text-zinc-400">
              {disabledTools.join(", ")}
            </span>
          </p>
        )}
      </div>

      {/* ── Quiet Footer ── */}
      <div className="mt-7 pt-5 border-t border-white/[0.06] flex items-center justify-between gap-3 text-[11px] text-zinc-500">
        <span>Windows x64 · Nexus {version}</span>
        {updateStatus.state === "available" ? (
          <button
            type="button"
            onClick={() => void window.nexusAPI?.openUpdateDownload?.()}
            className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2 transition-colors cursor-pointer"
          >
            {updateStatus.kind === "service" ? "Service update" : "Update"}{" "}
            {updateStatus.version} available · Download
          </button>
        ) : (
          <span>Running quietly in your system tray</span>
        )}
      </div>
    </div>
  );
};

export default Paired;
