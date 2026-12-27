"use client";

import React, { useEffect, useRef, useState } from "react";
import { IconKey, IconLock, IconLockOpen, IconX } from "@tabler/icons-react";
import { apiRequest } from "@/lib/api";
import { useDeviceStore } from "@/store/device.store";
import Modal from "@/components/ui/Modal";
import type {
  BlockedDataType,
  Device,
  UnlockDataType,
} from "@/store/types/deviceStore.types";
import ForgotPinForm from "./unlock/ForgotPinForm";
import PinUnlockForm from "./unlock/PinUnlockForm";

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
  const [pinDots, setPinDots] = useState(["", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [mode, setMode] = useState<"unlock" | "forgot">("unlock");
  const [otp, setOtp] = useState("");
  const [newPin, setNewPin] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const isLockMode = Boolean(
    device?.isUnlocked && onLock && !successMsg && mode === "unlock",
  );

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

  useEffect(() => {
    if (!open) {
      const raf = requestAnimationFrame(() => {
        setPin(["", "", "", ""]);
        setPinDots(["", "", "", ""]);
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
      const raf = requestAnimationFrame(() => {
        setPin(["", "", "", ""]);
        setPinDots(["", "", "", ""]);
      });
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

  if (!device) return null;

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
      console.log(next, pin);
      setPinDots(next);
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
      setPinDots(next);
      inputRefs.current[Math.min(digits.length, 3)]?.focus();
      return;
    }

    const next = [...pin];
    next[index] = digits;
    setPin(next);
    setPinDots(next);

    if (index < 3) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (inputsDisabled) return;
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "Enter" && isComplete) {
      void onUnlock(pin.join(""), device);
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
    const res = await apiRequest<{
      retryAfterSeconds?: number;
      retryAfter?: number;
    }>("/devices/forgot-pin/send-otp", { method: "POST" });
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
    if (onForgotPin) onForgotPin(device);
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
      setTimeout(() => onClose(), 1500);
    } else {
      setForgotError(res.msg || "Failed to reset device PIN.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !loading && onClose()}
      ariaLabel={
        mode === "forgot"
          ? "Reset Device PIN"
          : isLockMode
            ? "Lock Device"
            : "Unlock Device"
      }
      maxWidthClassName="max-w-sm"
    >
      <div className="w-full rounded-2xl border border-brand-border/50 bg-brand-card p-6 shadow-2xl shadow-purple-950/50">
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
              <h2 className="text-base font-semibold text-brand-glow">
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
            className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-glow/65 transition hover:bg-brand-overlay/70 hover:text-brand-glow disabled:opacity-50 cursor-pointer"
          >
            <IconX size={18} />
          </button>
        </div>

        {mode === "forgot" ? (
          <ForgotPinForm
            otp={otp}
            newPin={newPin}
            loading={forgotLoading}
            error={forgotError}
            success={forgotSuccess}
            otpCooldown={otpCooldown}
            onOtpChange={setOtp}
            onNewPinChange={setNewPin}
            onResendOtp={() => void sendResetOtp()}
            onBack={() => setMode("unlock")}
            onSubmit={(e) => void handleResetPinSubmit(e)}
          />
        ) : (
          <PinUnlockForm
            pin={pinDots}
            inputRefs={inputRefs}
            isLockMode={isLockMode}
            isBlocked={isBlocked}
            isComplete={isComplete}
            inputsDisabled={inputsDisabled}
            loading={loading}
            secondsLeft={secondsLeft}
            error={error}
            successMsg={successMsg}
            blockedData={blockedData}
            onPinChange={handlePinChange}
            onKeyDown={handleKeyDown}
            onForgotPin={() => void handleEnterForgotMode()}
            onClose={onClose}
            onSubmit={(e) => void handleSubmit(e)}
          />
        )}
      </div>
    </Modal>
  );
};

export default DeviceUnlockPopUp;
