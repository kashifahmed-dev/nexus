"use client";

import type React from "react";
import { IconCheck } from "@tabler/icons-react";

interface ForgotPinFormProps {
  otp: string;
  newPin: string;
  loading: boolean;
  error: string | null;
  success: string | null;
  otpCooldown: number;
  onOtpChange: (value: string) => void;
  onNewPinChange: (value: string) => void;
  onResendOtp: () => void;
  onBack: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function ForgotPinForm({
  otp,
  newPin,
  loading,
  error,
  success,
  otpCooldown,
  onOtpChange,
  onNewPinChange,
  onResendOtp,
  onBack,
  onSubmit,
}: ForgotPinFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {success ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-status-online/40 bg-status-online/15 px-3 py-3 text-center text-xs font-medium text-status-online">
          <IconCheck size={16} className="shrink-0" />
          <span>{success}</span>
        </div>
      ) : (
        <>
          {error && (
            <div className="rounded-xl border border-status-offline/40 bg-status-offline/15 px-3 py-2 text-center text-xs text-status-offline">
              {error}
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
                onClick={onResendOtp}
                disabled={loading || otpCooldown > 0}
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
              onChange={(e) => onOtpChange(e.target.value.replace(/\D/g, ""))}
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
              onChange={(e) => onNewPinChange(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
              className="w-full rounded-xl border border-brand-border/50 bg-brand-overlay/60 px-3.5 py-2.5 text-sm font-mono tracking-widest text-brand-glow outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/30"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onBack}
              disabled={loading}
              className="flex-1 rounded-xl border border-brand-border/40 bg-transparent px-4 py-2.5 text-xs font-medium text-brand-glow/75 transition hover:bg-brand-overlay/50 hover:text-brand-glow disabled:opacity-50 cursor-pointer"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={loading || otp.length < 6 || newPin.length !== 4}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-brand/50 bg-brand/25 px-4 py-2.5 text-xs font-semibold text-brand-glow transition hover:bg-brand/40 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              {loading && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-glow/30 border-t-white" />
              )}
              <span>{loading ? "Resetting..." : "Reset PIN"}</span>
            </button>
          </div>
        </>
      )}
    </form>
  );
}
