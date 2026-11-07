"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useDevices } from "../store/useDevices";
import { useUserCredentials } from "../store/useUserCredentials";
import {
  Laptop,
  X,
  CheckCircle2,
  AlertCircle,
  Download,
  Copy,
} from "lucide-react";
import useData from "../store/useData";
import { IconReload } from "@tabler/icons-react";
const WindowAlert = ({
  setWindowAlert,
}: {
  setWindowAlert?: (val: boolean) => void;
}) => {
  // const isDownloadAlertOpen = useData((state) => state.isDownloadAlertOpen);
  const closeDownloadAlert = useData((state) => state.closeDownloadAlert);
  const localBackendVersion = useData((state) => state.localBackendVersion);

  const handleClose = () => {
    if (setWindowAlert) setWindowAlert(false);
    closeDownloadAlert();
  };

  const realNexusDownloadHandler = () => {
    handleClose();
    window.location.href =
      "https://gitlab.com/api/v4/projects/88090884/packages/generic/nexus-desktop/3.1.0/nexus-setup.exe";
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 z-9999"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-lg bg-zinc-900/95 border border-brand-border/70 rounded-2xl p-6 sm:p-7 shadow-2xl shadow-brand/20 text-white flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1 rounded-lg transition"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 shrink-0 mt-0.5">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="flex flex-col gap-1.5 text-left">
            <h3 className="text-base font-semibold text-white">
              Download Nexus v{localBackendVersion} (Windows)
            </h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              <strong className="text-amber-400 font-medium">Notice:</strong>{" "}
              Because Nexus is a free open-source companion, browsers and
              Windows Defender may flag the download or mark it as unverified.
            </p>
          </div>
        </div>

        <div className="bg-brand-surface/40 border border-brand-border/40 rounded-xl p-3.5 space-y-2 text-xs text-zinc-300">
          <div className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-hover shrink-0 mt-1.5" />
            <span>
              <strong>Browser warning:</strong> If Chrome/Edge blocks the file,
              click &quot;Keep&quot; or &quot;Download unverified file&quot;.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-hover shrink-0 mt-1.5" />
            <span>
              <strong>SmartScreen alert:</strong> Click &quot;More info&quot;
              &rarr; &quot;Run anyway&quot;.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-hover shrink-0 mt-1.5" />
            <span>
              <strong>Run with Administrator rights:</strong> Required for live
              hardware sensors (CPU/GPU temps) and background service
              auto-start.
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={realNexusDownloadHandler}
            className="px-5 py-2.5 bg-linear-to-r from-brand to-brand-hover hover:brightness-110 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-lg shadow-brand/30 cursor-pointer active:scale-95"
          >
            <Download className="w-4 h-4" />
            <span>Download Nexus.exe</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const PairCodeBox = ({ code }: { code: string }) => {
  return (
    <div
      className="w-11 h-13 rounded-xl border border-brand-border/60 bg-brand-base/80
      text-xl font-mono font-bold text-white shadow-[0_0_15px_rgba(168,85,247,0.15)]
      flex items-center justify-center transition-all duration-200 hover:border-brand-glow hover:scale-105"
    >
      {code}
    </div>
  );
};
const PairDevice = ({
  setWindowAlert,
}: {
  setWindowAlert?: (val: boolean) => void;
}) => {
  const { isPairModalOpen, closePairModal } = useDevices();
  const token = useUserCredentials((state) => state.token);
  const {
    code,
    expiresIn,
    cooldown,
    isLoading,
    error,
    setError,
    localBackendVersion,
    openDownloadAlert,
    fetchOrGenerateCode,
    tick,
    resetPairing,
  } = useData();

  const [success, setSuccess] = useState<string | null>(null);
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Close modal and cleanup
  const handleClose = useCallback(() => {
    if (isLoading) return;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    resetPairing();
    setSuccess(null);
    closePairModal();
  }, [isLoading, resetPairing, closePairModal]);

  // 1-second countdown tick for TTL & cooldown
  useEffect(() => {
    if (!isPairModalOpen) return;
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [isPairModalOpen, tick]);

  // Sync active code or fetch new on modal open
  useEffect(() => {
    if (!isPairModalOpen || !token) return;
    fetchOrGenerateCode(token);
  }, [isPairModalOpen, token, fetchOrGenerateCode]);

  // Listen for pairing completion
  useEffect(() => {
    if (!isPairModalOpen) return;

    const onWsMessage = (e: Event) => {
      const customEvent = e as CustomEvent;
      const payload = customEvent.detail;
      if (
        payload?.type === "device_list" ||
        payload?.type === "pairing_success"
      ) {
        setSuccess("Pairing Successful! Machine linked.");
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        closeTimerRef.current = setTimeout(() => {
          handleClose();
        }, 2000);
      }
    };

    window.addEventListener("nexus_ws_message", onWsMessage);
    return () => {
      window.removeEventListener("nexus_ws_message", onWsMessage);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, [isPairModalOpen, handleClose]);

  const handleDownloadNexus = () => {
    if (setWindowAlert) setWindowAlert(true);
    openDownloadAlert();
  };

  if (!isPairModalOpen) return null;
  return (
    <div
      className="fixed inset-0 z-999 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-md bg-brand-base/95 border border-brand-border/60 rounded-2xl p-6 sm:p-7 shadow-2xl shadow-brand/10 text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle Ambient Glow */}
        <div className="absolute -top-12 -left-12 w-32 h-32 bg-brand/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-brand-hover/15 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={handleClose}
          disabled={isLoading}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-50 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-brand-surface/80 border border-brand-border/60 flex items-center justify-center text-brand-hover mb-3 shadow-[0_0_15px_rgba(168,85,247,0.25)]">
            <Laptop className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white">
            Link Companion Device
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-xs">
            Enter this 6-character code in your Nexus Desktop app to pair.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/40 border border-red-500/30 flex items-start gap-2.5 text-red-300 text-xs sm:text-sm">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Success Alert */}
        {success && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 flex items-center gap-2.5 text-emerald-300 text-xs sm:text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Pairing Form */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="pairing-code"
              className="text-xs font-semibold text-zinc-400 uppercase tracking-wider text-center"
            >
              Pairing Code
            </label>
            <div className="flex justify-center items-center gap-2">
              {code.split("").map((codeChar: string, index: number) => {
                return <PairCodeBox key={index} code={codeChar} />;
              })}
            </div>

            {/* Expiry Countdown */}
            <div className="text-center text-xs mt-2 font-mono">
              {expiresIn > 0 ? (
                <span className="text-zinc-400">
                  Expires in{" "}
                  <span className="text-brand-hover font-semibold">
                    {Math.floor(expiresIn / 60)}:
                    {(expiresIn % 60).toString().padStart(2, "0")}
                  </span>
                </span>
              ) : (
                <span className="text-rose-400 font-medium">
                  Code expired. Please request a new code.
                </span>
              )}
            </div>
          </div>

          <div className="flex justify-center items-center gap-2 pt-1">
            <button
              type="button"
              disabled={isLoading || !code || code.includes("-")}
              className={`w-full py-3 px-4 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all bg-linear-to-r from-brand to-brand-hover hover:brightness-110 text-white shadow-lg shadow-brand/30 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.99] ${!code.includes("-") ? "block" : "hidden"}`}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(code);
                  setSuccess("Code copied to clipboard");
                  setTimeout(() => setSuccess(null), 3000);
                } catch {
                  setError("Failed to copy code");
                }
              }}
            >
              <Copy className="w-4 h-4" />
              <span>Copy</span>
            </button>
            <button
              type="button"
              disabled={isLoading || cooldown > 0 || !token}
              className="w-full py-3 px-4 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all bg-linear-to-r from-brand to-brand-hover hover:brightness-110 text-white shadow-lg shadow-brand/30 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.99]"
              onClick={() => token && fetchOrGenerateCode(token, true)}
            >
              <div className={isLoading ? "animate-spin" : ""}>
                <IconReload className="w-4 h-4" />
              </div>
              <span>{cooldown > 0 ? `Wait ${cooldown}s` : "Request Code"}</span>
            </button>
          </div>
        </div>

        {/* Footer Companion Download */}
        <div className="mt-5 pt-4 border-t border-zinc-800/80 flex flex-col gap-3">
          <div className="flex items-center justify-between bg-brand-surface/40 border border-brand-border/40 rounded-xl p-3">
            <div className="flex flex-col text-left">
              <span className="text-xs font-semibold text-zinc-200">
                Nexus Desktop App
              </span>
              <span className="text-[11px] text-zinc-400">
                Run it on your PC to link it securely.
              </span>
            </div>
            <button
              type="button"
              onClick={handleDownloadNexus}
              className="flex items-center gap-2 px-3 py-1.5 bg-brand/20 hover:bg-brand/35 border border-brand-border/50 text-brand-glow hover:text-white rounded-lg text-xs font-medium transition-all cursor-pointer shrink-0 active:scale-95"
            >
              <Download className="w-3.5 h-3.5 text-brand-hover" />
              <span>Nexus.exe (v{localBackendVersion})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export { PairDevice, WindowAlert };
