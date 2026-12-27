"use client";

import type React from "react";
import { IconAlertTriangle, IconCheck } from "@tabler/icons-react";
import type { BlockedDataType } from "@/store/types/deviceStore.types";
import { useState } from "react";

export function formatRetryTime(totalSeconds: number) {
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

interface PinUnlockFormProps {
  pin: string[];
  inputRefs: React.MutableRefObject<Array<HTMLInputElement | null>>;
  isLockMode: boolean;
  isBlocked: boolean;
  isComplete: boolean;
  inputsDisabled: boolean;
  loading: boolean;
  secondsLeft: number;
  error: string | null;
  successMsg: string | null;
  blockedData: BlockedDataType | null;
  onPinChange: (index: number, raw: string) => void;
  onKeyDown: (index: number, e: React.KeyboardEvent<HTMLInputElement>) => void;
  onForgotPin: () => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function PinUnlockForm({
  pin,
  inputRefs,
  isLockMode,
  isBlocked,
  isComplete,
  inputsDisabled,
  loading,
  secondsLeft,
  error,
  successMsg,
  blockedData,
  onPinChange,
  onKeyDown,
  onForgotPin,
  onClose,
  onSubmit,
}: PinUnlockFormProps) {
  return (
    <form onSubmit={onSubmit}>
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

      {!isLockMode && !successMsg && (
        <div className="mb-6 flex justify-center gap-3">
          {[0, 1, 2, 3].map((i) => (
            <input
              key={i}
              ref={(el) => {
                inputRefs.current[i] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={pin[i] ? "•" : ""}
              disabled={inputsDisabled}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="disabled"
              onChange={(e) => {
                onPinChange(i, e.target.value);
              }}
              onKeyDown={(e) => onKeyDown(i, e)}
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
            onClick={onForgotPin}
            className="text-xs font-medium text-brand-glow underline-offset-4 hover:underline cursor-pointer"
          >
            Forgot PIN?
          </button>
        </div>
      )}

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
  );
}
