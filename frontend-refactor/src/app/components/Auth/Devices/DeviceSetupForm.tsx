"use client";
import React, { useCallback, useEffect, useState } from "react";
import {
  IconCheck,
  IconCopy,
  IconDownload,
  IconPlus,
  IconReload,
} from "@tabler/icons-react";
import { apiRequest } from "@/lib/api";
import { wsService } from "@/services/websocket/ws.service";

type DeviceSetupFormProps = {
  onComplete?: () => void;
  onCancel?: () => void;
};
const ParingCodeForm = ({
  pairingCode,
  onRetry,
  retryCooldown = 0,
  rateLimitMsg = "",
}: {
  pairingCode: string;
  onRetry: () => Promise<void>;
  retryCooldown?: number;
  rateLimitMsg?: string;
}) => {
  const [deviceName, setDeviceName] = useState("");
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const handleCopy = () => {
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
        <div className="mb-4 p-2.5 bg-amber-500/20 border border-amber-500/40 rounded-xl text-xs text-amber-200 text-center animate-fade-in">
          {rateLimitMsg}
        </div>
      )}
      <p className="text-xs text-purple-200/70 font-medium">
        Wanna Join Nexus?
      </p>
      <p className="text-sm font-bold text-white mb-4">
        Put this Code into the Companion Software
      </p>
      {/* 6 Code Boxes */}
      <div className="flex justify-between gap-1.5 mb-5">
        {pairingCode
          .padEnd(6, "-")
          .split("")
          .map((char, i) => (
            <div
              key={i}
              className="w-10 h-12 sm:w-12 sm:h-14 bg-white/10 border border-white/20 rounded-lg sm:rounded-xl flex items-center justify-center text-lg sm:text-xl font-extrabold tracking-widest text-white shadow-inner"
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
          className="min-w-0 flex-1 bg-black/30 border border-white/15 rounded-xl px-3 py-2.5 text-xs text-white placeholder-purple-300/40 outline-none focus:border-purple-300 transition"
        />
        <button
          type="button"
          onClick={handleCopy}
          className="shrink-0 bg-black/40 hover:bg-black/60 border border-white/15 text-white px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
        >
          {copied ? (
            <IconCheck size={15} className="text-green-400" />
          ) : (
            <IconCopy size={15} />
          )}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
        <button
          type="button"
          disabled={generating || retryCooldown > 0}
          onClick={handleRetry}
          className="shrink-0 bg-black/40 hover:bg-black/60 border border-white/15 text-white px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className={`${generating ? "animate-spin" : ""}`}>
            <IconReload size={15} />
          </div>
          <span className="whitespace-nowrap">
            {generating
              ? "Generating..."
              : retryCooldown > 0
                ? `Wait ${retryCooldown}s`
                : "Retry"}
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
const CreatePinForm = ({
  defaultDeviceName = "",
  successMsg = "",
  onSubmit,
}: {
  defaultDeviceName?: string;
  successMsg?: string;
  onSubmit: (pin: string, name: string) => Promise<void> | void;
}) => {
  const [pin, setPin] = useState(["", "", "", ""]);
  const [deviceName, setDeviceName] = useState(defaultDeviceName);
  const [loading, setLoading] = useState<boolean>(false);
  const handlePinChange = (index: number, val: string) => {
    if (val.length > 1) val = val.slice(-1);
    const newPin = [...pin];
    newPin[index] = val;
    setPin(newPin);

    // Auto-focus next box
    if (val && index < 3) {
      document.getElementById(`pin-${index + 1}`)?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      document.getElementById(`pin-${index - 1}`)?.focus();
    }
  };
  const handleAddDevice = async () => {
    if (pin.some((p) => !p)) return;
    setLoading(true);
    await onSubmit(pin.join(""), deviceName);
    setLoading(false);
  };
  return (
    <div>
      {successMsg && (
        <div className="mb-4 p-2.5 bg-green-500/20 border border-green-500/40 rounded-xl text-xs text-green-200 text-center animate-fade-in">
          {successMsg}
        </div>
      )}
      <p className="text-xs text-pink-400 font-bold uppercase tracking-wider">
        Do not Forget It
      </p>
      <p className="text-sm font-bold text-white mb-4">
        Create The Pin for the Device
      </p>

      {/* 4 PIN Boxes */}
      <div className="flex justify-center gap-2 sm:gap-3 mb-5">
        {[0, 1, 2, 3].map((i) => (
          <input
            key={i}
            id={`pin-${i}`}
            type="password"
            maxLength={1}
            value={pin[i]}
            onChange={(e) => handlePinChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            className="w-11 h-13 sm:w-12 sm:h-14 bg-white/10 border border-white/20 rounded-xl text-center text-xl sm:text-2xl font-bold text-white outline-none focus:border-purple-300 transition"
          />
        ))}
      </div>

      {/* Device Name + Add Device Button */}
      <div className="flex items-center gap-2 mb-4">
        <input
          type="text"
          placeholder="Device Name"
          value={deviceName}
          onChange={(e) => setDeviceName(e.target.value)}
          className="flex-1 bg-black/30 border border-white/15 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-purple-300 transition"
        />
        <button
          type="button"
          disabled={loading || pin.some((p) => !p)}
          onClick={handleAddDevice}
          className="bg-black/40 hover:bg-purple-600/50 border border-white/15 text-white px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
        >
          {loading ? (
            <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <IconPlus size={15} />
          )}
          <span>{loading ? "Adding..." : "Add Device"}</span>
        </button>
      </div>
    </div>
  );
};

export const DeviceSetupForm = ({ onComplete }: DeviceSetupFormProps) => {
  const [step, setStep] = useState<"pair" | "pin">("pair");
  const [pairingCode, setPairingCode] = useState<string>("------");
  const [countdown, setCountdown] = useState(300);
  const [deviceId, setDeviceId] = useState("");
  const [successMsg, setSuccessMsg] = useState<string>("");
  const [retryCooldown, setRetryCooldown] = useState(0);
  const [rateLimitMsg, setRateLimitMsg] = useState("");

  useEffect(() => {
    if (retryCooldown <= 0) return;
    const t = setInterval(() => setRetryCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [retryCooldown]);

  const fetchCode = useCallback(async (isRetry = true) => {
    setRateLimitMsg("");
    const res = await apiRequest<{
      code: string;
      expiresIn: number;
      retryAfter?: number;
    }>("/devices/pairing-code", isRetry ? { method: "POST" } : undefined);

    if (res.success && res.data?.code) {
      setPairingCode(res.data.code);
      setCountdown(res.data.expiresIn || 300);
    } else if (res.data?.retryAfter) {
      setRetryCooldown(res.data.retryAfter);
      setRateLimitMsg(
        `⚠️ Rate limit reached. Please wait ${res.data.retryAfter}s before retrying.`,
      );
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    apiRequest<{
      status: string;
      deviceId?: string;
      deviceName?: string;
      code?: string;
      expiresIn?: number;
    }>("/devices/pairing-status").then((res) => {
      if (ignore || !res.success || !res.data) return;

      if (res.data.status === "paired" && res.data.deviceId) {
        setDeviceId(res.data.deviceId);
        setStep("pin");
        setSuccessMsg(
          `✨ Device "${res.data.deviceName || "PC"}" paired! Complete your PIN setup.`,
        );
      } else if (res.data.code) {
        setPairingCode(res.data.code);
        setCountdown(res.data.expiresIn || 300);
      }
    });
    return () => {
      ignore = true;
    };
  }, []);
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [countdown]);
  useEffect(() => {
    if (step !== "pair") return;
    wsService.connect();
    const unsubscribe = wsService.on("device_paired", (msg) => {
      setDeviceId(msg.deviceId);
      setStep("pin");
      setSuccessMsg(
        `✨ Companion "${msg.deviceName || "PC"}" connected! Now create your secure Sudo PIN.`,
      );
    });
    return () => {
      unsubscribe();
    };
  }, [step]);

  // Submit PIN:
  const handlePinSubmit = async (pin: string, name: string) => {
    const res = await apiRequest("/devices/pin", {
      method: "POST",
      body: { deviceId, pin, deviceName: name },
    });
    if (res.success) onComplete?.();
  };

  return (
    <div className="w-full flex flex-col">
      {/* Step 1 or Step 2 */}
      {step === "pair" ? (
        <ParingCodeForm
          pairingCode={pairingCode}
          onRetry={fetchCode}
          retryCooldown={retryCooldown}
          rateLimitMsg={rateLimitMsg}
        />
      ) : (
        <CreatePinForm
          defaultDeviceName="Nexus PC"
          successMsg={successMsg}
          onSubmit={handlePinSubmit}
        />
      )}

      {/* Shared Bottom Download Box */}
      <div className="bg-black/30 border border-white/10 rounded-2xl p-4 flex flex-col items-center gap-2.5 mt-5 text-center">
        <p className="text-xs font-semibold text-purple-200/90">
          Download the Companion Software Now
        </p>
        <a
          href="/downloads/Nexus-Setup-v3.0.0.exe"
          download
          className="bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white text-xs font-bold px-4 py-2 rounded-full flex items-center gap-1.5 shadow-lg shadow-purple-950 transition cursor-pointer"
        >
          <IconDownload size={15} />
          <span>Nexus-Setup-v3.0.0</span>
        </a>
      </div>
    </div>
  );
};

export default DeviceSetupForm;
