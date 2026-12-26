"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  IconAlertTriangle,
  IconCheck,
  IconKey,
  IconLock,
  IconLockOpen,
  IconX,
} from "@tabler/icons-react";
import { apiRequest } from "@/lib/api";
import { useDeviceStore } from "@/store/device.store";
import { BlockedDataType, Device, UnlockDataType } from "@/store/types/deviceStore.types";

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
  const [mode, setMode] = useState<"unlock" | "forgot">("unlock");
  const [otp, setOtp] = useState("");
  const [newPin, setNewPin] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const isLockMode = Boolean(device?.isUnlocked && onLock && !successMsg && mode === "unlock");

  useEffect(() => {
    const nextSeconds = blockedData?.blocked
      ? (blockedData.retryAfterSeconds ?? 0)
      : 0;
    const raf = requestAnimationFrame(() => setSecondsLeft(nextSeconds));
    return () => cancelAnimationFrame(raf);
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
      const raf = requestAnimationFrame(() => {
        setPin(["", "", "", ""]);
        setMode("unlock");
        setOtp("");
        setNewPin("");
        setForgotError(null);
        setForgotSuccess(null);
        setOtpCooldown(0);
      });
      return () => cancelAnimationFrame(raf);
    }

    if (error) {
      const raf = requestAnimationFrame(() => setPin(["", "", "", ""]));
      return () => cancelAnimationFrame(raf);
    }

    if (mode === "unlock" && !isBlocked && !isLockMode && !successMsg) {
      const timer = setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [open, device?.id, isBlocked, isLockMode, error, successMsg, mode]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setInterval(() => setOtpCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [otpCooldown]);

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

  const sendResetOtp = async () => {
    if (forgotLoading || otpCooldown > 0) return;
    setForgotLoading(true);
    setForgotError(null);
    const res = await apiRequest<{ retryAfterSeconds?: number; retryAfter?: number }>(
      "/devices/forgot-pin/send-otp",
      { method: "POST" },
    );
    setForgotLoading(false);

    if (res.success) {
      setOtpCooldown(res.data?.retryAfterSeconds ?? 60);
    } else {
      if (res.data?.retryAfterSeconds || res.data?.retryAfter) {
        setOtpCooldown(res.data.retryAfterSeconds ?? res.data.retryAfter ?? 60);
      }
      setForgotError(res.msg || "Failed to send OTP.");
    }
  };

  const handleEnterForgotMode = async () => {
    if (onForgotPin && device) onForgotPin(device);
    setMode("forgot");
    setForgotError(null);
    setForgotSuccess(null);
    await sendResetOtp();
  };

  const handleResetPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotLoading || otp.trim().length < 6 || newPin.trim().length !== 4) {
      return;
    }
    setForgotLoading(true);
    setForgotError(null);

    const res = await apiRequest<UnlockDataType>("/devices/forgot-pin/reset", {
      method: "POST",
      body: {
        deviceId: device.id,
        otp: otp.trim(),
        newPin: newPin.trim(),
      },
    });
    setForgotLoading(false);

    if (res.success) {
      useDeviceStore.getState().updateDeviceStatus(device.id, {
        isUnlocked: true,
        unlockedUntil: res.data?.expiresAt ?? null,
      });
      setForgotSuccess(res.msg || "Device PIN reset & unlocked!");
      setTimeout(() => {
        onClose();
      }, 1500);
    } else {
      setForgotError(res.msg || "Failed to reset device PIN.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-base/70 px-4 backdrop-blur-sm"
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
              {mode === "forgot" ? (
                <IconKey size={20} stroke={1.8} />
              ) : isLockMode ? (
                <IconLockOpen size={20} stroke={1.8} />
              ) : (
                <IconLock size={20} stroke={1.8} />
              )}
            </div>
            <div>
              <h2
                id="unlock-device-title"
                className="text-base font-semibold text-brand-glow"
              >
                {mode === "forgot"
                  ? "Reset Device PIN"
                  : isLockMode
                    ? "Lock Device"
                    : "Unlock Device"}
              </h2>
              <p className="text-xs text-brand-glow/65">
                {mode === "forgot" ? (
                  <>
                    Verify email OTP for{" "}
                    <span className="font-medium text-brand-glow">
                      {displayName}
                    </span>
                  </>
                ) : isLockMode ? (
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
            className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-glow/65 transition hover:bg-brand-overlay/70 hover:text-brand-glow disabled:opacity-50"
          >
            <IconX size={18} />
          </button>
        </div>

        {/* Form */}
        {mode === "forgot" ? (
          <form onSubmit={handleResetPinSubmit} className="space-y-4">
            {forgotSuccess ? (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-status-online/40 bg-status-online/15 px-3 py-3 text-center text-xs font-medium text-status-online">
                <IconCheck size={16} className="shrink-0" />
                <span>{forgotSuccess}</span>
              </div>
            ) : (
              <>
                {forgotError && (
                  <div className="rounded-xl border border-status-offline/40 bg-status-offline/15 px-3 py-2 text-center text-xs text-status-offline">
                    {forgotError}
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="forgot-pin-otp"
                      className="text-xs font-medium text-brand-glow/75"
                    >
                      6-Digit Email OTP
                    </label>
                    <button
                      type="button"
                      onClick={sendResetOtp}
                      disabled={forgotLoading || otpCooldown > 0}
                      className="text-[11px] font-medium text-brand-glow hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : "Resend OTP"}
                    </button>
                  </div>
                  <input
                    id="forgot-pin-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter 6-digit OTP"
                    className="w-full rounded-xl border border-brand-border/50 bg-brand-overlay/60 px-3.5 py-2.5 text-sm font-mono tracking-widest text-brand-glow outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/30"
                  />
                </div>

                <div>
                  <label
                    htmlFor="forgot-pin-new"
                    className="mb-1.5 block text-xs font-medium text-brand-glow/75"
                  >
                    New 4-Digit PIN
                  </label>
                  <input
                    id="forgot-pin-new"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                    placeholder="••••"
                    className="w-full rounded-xl border border-brand-border/50 bg-brand-overlay/60 px-3.5 py-2.5 text-sm font-mono tracking-widest text-brand-glow outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/30"
                  />
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setMode("unlock")}
                    disabled={forgotLoading}
                    className="flex-1 rounded-xl border border-brand-border/40 bg-transparent px-4 py-2.5 text-xs font-medium text-brand-glow/75 transition hover:bg-brand-overlay/50 hover:text-brand-glow disabled:opacity-50 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={
                      forgotLoading || otp.length < 6 || newPin.length !== 4
                    }
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-brand/50 bg-brand/25 px-4 py-2.5 text-xs font-semibold text-brand-glow transition hover:bg-brand/40 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    {forgotLoading && (
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-glow/30 border-t-white" />
                    )}
                    <span>{forgotLoading ? "Resetting..." : "Reset PIN"}</span>
                  </button>
                </div>
              </>
            )}
          </form>
        ) : (
        <form onSubmit={handleSubmit}>
          {successMsg ? (
            <div className="mb-5 flex items-center justify-center gap-2 rounded-xl border border-status-online/40 bg-status-online/15 px-3 py-3 text-center text-xs font-medium text-status-online">
              <IconCheck size={16} className="shrink-0" />
              <span>{successMsg}</span>
            </div>
          ) : isBlocked ? (
            <div className="mb-4 rounded-xl border border-status-sudo/40 bg-status-sudo/15 px-3 py-2.5 text-center text-xs text-status-sudo">
              <div className="flex items-center justify-center gap-1.5 font-medium">
                <IconAlertTriangle size={15} />
                <span>Too many wrong attempts</span>
              </div>
              <p className="mt-1 text-[11px] text-status-sudo/80">
                {secondsLeft > 0
                  ? `Try again in ${formatRetryTime(secondsLeft)}`
                  : "Please wait before trying again"}
              </p>
            </div>
          ) : (
            (error ||
              (blockedData && typeof blockedData.attemptsLeft === "number")) && (
              <div className="mb-4 rounded-xl border border-status-offline/40 bg-status-offline/15 px-3 py-2 text-center text-xs text-status-offline">
                {error && <p>{error}</p>}
                {blockedData && typeof blockedData.attemptsLeft === "number" && (
                  <p className="mt-0.5 text-[11px] text-status-offline/80">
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
                  className="h-14 w-12 rounded-xl border border-brand-border/50 bg-brand-overlay/60 text-center text-2xl font-bold text-brand-glow outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/30 disabled:cursor-not-allowed disabled:opacity-40"
                />
              ))}
            </div>
          )}

          {!isLockMode && !successMsg && (
            <div className="mb-4 text-center">
              <button
                type="button"
                onClick={handleEnterForgotMode}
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
                className="flex-1 rounded-xl border border-brand-border/40 bg-transparent px-4 py-2.5 text-xs font-medium text-brand-glow/75 transition hover:bg-brand-overlay/50 hover:text-brand-glow disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={(!isLockMode && !isComplete) || inputsDisabled}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold text-brand-glow transition disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer ${
                  isLockMode
                    ? "border-status-offline/50 bg-status-offline/25 hover:bg-status-offline/40"
                    : "border-brand/50 bg-brand/25 hover:bg-brand/40"
                }`}
              >
                {loading && (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-glow/30 border-t-white" />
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
        )}
      </div>
    </div>
  );
};

export default DeviceUnlockPopUp;
