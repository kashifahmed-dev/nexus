"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  IconAlertTriangle,
  IconCheck,
  IconLock,
  IconLockOpen,
  IconX,
} from "@tabler/icons-react";
import { BlockedDataType, Device } from "@/store/types/deviceStore.types";

export interface DeviceUnlockPopUpProps {
  open: boolean;
  device: Device | null;
  error?: string | null;
  successMsg?: string | null;
  blockedData?: BlockedDataType | null;
  loading?: boolean;
  onClose: () => void;
  onUnlock: (pin: string, device: Device) => Promise<void> | void;
  onLock?: (device: Device) => Promise<void> | void;
  onForgotPin?: (device: Device) => void;
}

function formatRetryTime(totalSeconds: number) {
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

const DeviceUnlockPopUp = ({
  open,
  device,
  error = null,
  successMsg = null,
  blockedData = null,
  loading = false,
  onClose,
  onUnlock,
  onLock,
  onForgotPin,
}: DeviceUnlockPopUpProps) => {
  const [pin, setPin] = useState(["", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const isLockMode = Boolean(device?.isUnlocked && onLock && !successMsg);

  useEffect(() => {
    if (blockedData?.blocked) {
      setSecondsLeft(blockedData.retryAfterSeconds ?? 0);
    } else {
      setSecondsLeft(0);
    }
  }, [blockedData]);

  useEffect(() => {
    if (!open || !blockedData?.blocked || secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [open, blockedData?.blocked, secondsLeft]);

  const isBlocked =
    Boolean(blockedData?.blocked) &&
    (blockedData?.retryAfterSeconds === undefined || secondsLeft > 0);

  // Clear PIN and focus first box on open or after an error
  useEffect(() => {
    if (!open) {
      setPin(["", "", "", ""]);
      return;
    }

    if (error) {
      setPin(["", "", "", ""]);
    }

    if (!isBlocked && !isLockMode && !successMsg) {
      const timer = setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [open, device?.id, isBlocked, isLockMode, error, successMsg]);

  useEffect(() => {
    if (!open) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [open, loading, onClose]);

  if (!open || !device) return null;

  const displayName = device.deviceName || device.name || "Nexus Device";
  const isComplete = pin.every((digit) => digit.length === 1);
  const inputsDisabled = loading || isBlocked || Boolean(successMsg);

  const handlePinChange = (index: number, raw: string) => {
    if (inputsDisabled) return;
    const digits = raw.replace(/\D/g, "");
    if (!digits) {
      const next = [...pin];
      next[index] = "";
      setPin(next);
      return;
    }

    if (digits.length > 1) {
      const next = [...pin];
      digits
        .slice(0, 4)
        .split("")
        .forEach((d, i) => {
          next[i] = d;
        });
      setPin(next);
      const focusIdx = Math.min(digits.length, 3);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...pin];
    next[index] = digits;
    setPin(next);

    if (index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (inputsDisabled) return;
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "Enter" && isComplete) {
      onUnlock(pin.join(""), device);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || successMsg) return;

    if (isLockMode && onLock) {
      await onLock(device);
      return;
    }

    if (!isComplete || isBlocked) return;
    await onUnlock(pin.join(""), device);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
      onClick={() => !loading && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-device-title"
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-brand-border/50 bg-brand-card p-6 shadow-2xl shadow-purple-950/50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-border/50 bg-brand-overlay text-brand-glow">
              {isLockMode ? (
                <IconLockOpen size={20} stroke={1.8} />
              ) : (
                <IconLock size={20} stroke={1.8} />
              )}
            </div>
            <div>
              <h2
                id="unlock-device-title"
                className="text-base font-semibold text-white"
              >
                {isLockMode ? "Lock Device" : "Unlock Device"}
              </h2>
              <p className="text-xs text-slate-400">
                {isLockMode ? (
                  <>
                    Lock{" "}
                    <span className="font-medium text-brand-glow">
                      {displayName}
                    </span>{" "}
                    now?
                  </>
                ) : (
                  <>
                    Enter PIN for{" "}
                    <span className="font-medium text-brand-glow">
                      {displayName}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-brand-overlay/70 hover:text-white disabled:opacity-50"
          >
            <IconX size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {successMsg ? (
            <div className="mb-5 flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-3 text-center text-xs font-medium text-emerald-200">
              <IconCheck size={16} className="shrink-0" />
              <span>{successMsg}</span>
            </div>
          ) : isBlocked ? (
            <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2.5 text-center text-xs text-amber-200">
              <div className="flex items-center justify-center gap-1.5 font-medium">
                <IconAlertTriangle size={15} />
                <span>Too many wrong attempts</span>
              </div>
              <p className="mt-1 text-[11px] text-amber-200/80">
                {secondsLeft > 0
                  ? `Try again in ${formatRetryTime(secondsLeft)}`
                  : "Please wait before trying again"}
              </p>
            </div>
          ) : (
            (error ||
              (blockedData && typeof blockedData.attemptsLeft === "number")) && (
              <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-center text-xs text-rose-200">
                {error && <p>{error}</p>}
                {blockedData && typeof blockedData.attemptsLeft === "number" && (
                  <p className="mt-0.5 text-[11px] text-rose-200/80">
                    Attempts remaining: {blockedData.attemptsLeft}
                  </p>
                )}
              </div>
            )
          )}

          {/* 4 PIN Boxes (only in unlock mode and before success) */}
          {!isLockMode && !successMsg && (
            <div className="mb-6 flex justify-center gap-3">
              {[0, 1, 2, 3].map((i) => (
                <input
                  key={i}
                  ref={(el) => {
                    inputRefs.current[i] = el;
                  }}
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pin[i]}
                  disabled={inputsDisabled}
                  onChange={(e) => handlePinChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  aria-label={`PIN digit ${i + 1}`}
                  className="h-14 w-12 rounded-xl border border-brand-border/50 bg-brand-overlay/60 text-center text-2xl font-bold text-white outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/30 disabled:cursor-not-allowed disabled:opacity-40"
                />
              ))}
            </div>
          )}

          {!isLockMode && !successMsg && blockedData?.showForgotPin && onForgotPin && (
            <div className="mb-4 text-center">
              <button
                type="button"
                onClick={() => onForgotPin(device)}
                className="text-xs font-medium text-brand-glow underline-offset-4 hover:underline cursor-pointer"
              >
                Forgot PIN?
              </button>
            </div>
          )}

          {/* Actions */}
          {!successMsg && (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="flex-1 rounded-xl border border-brand-border/40 bg-transparent px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-brand-overlay/50 hover:text-white disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={(!isLockMode && !isComplete) || inputsDisabled}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer ${
                  isLockMode
                    ? "border-rose-500/50 bg-rose-500/25 hover:bg-rose-500/40"
                    : "border-brand/50 bg-brand/25 hover:bg-brand/40"
                }`}
              >
                {loading && (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                )}
                <span>
                  {loading
                    ? isLockMode
                      ? "Locking..."
                      : "Unlocking..."
                    : isLockMode
                      ? "Lock Now"
                      : isBlocked && secondsLeft > 0
                        ? `Locked (${formatRetryTime(secondsLeft)})`
                        : "Unlock"}
                </span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default DeviceUnlockPopUp;
