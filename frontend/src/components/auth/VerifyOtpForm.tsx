"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { InputEl, inputStyle } from "./InputEl";
import { apiRequest } from "@/lib/api";
import { useAuthStore, User } from "@/store/userData.store";

type VerifyOtpFormProps = {
  userData: { name: string; email: string; password: string };
  initialSeconds?: number;
  onBack: () => void;
  onError: (msg: string | null) => void;
  onSuccess: (msg: string | null) => void;
};

export const VerifyOtpForm = ({
  userData,
  initialSeconds = 60,
  onBack,
  onError,
  onSuccess,
}: VerifyOtpFormProps) => {
  const router = useRouter();
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [countdown, setCountDown] = useState<number>(initialSeconds);
  const [resending, setResending] = useState<boolean>(false);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountDown((c) => c - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);
  const handleResend = async () => {
    onError(null);
    onSuccess(null);
    setResending(true);
    const res = await apiRequest<{ retryAfterSeconds?: number }>(
      "/auth/send-otp",
      {
        method: "POST",
        body: { email: userData.email },
      },
    );
    setResending(false);
    if (!res.success) {
      onError(res.msg || "Failed to resend code");
      return;
    }
    const seconds = res.data?.retryAfterSeconds || 60;
    setCountDown(seconds);
    onSuccess("A new code was sent to your email!");
  };
  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    onError(null);
    onSuccess(null);
    setLoading(true);

    if (!otp || otp.length < 6) {
      onError("Please enter the complete 6-digit OTP code");
      setLoading(false);
      return;
    }

    const res = await apiRequest<{ token?: string; user: User }>(
      "/auth/register",
      {
        method: "POST",
        body: {
          name: userData.name,
          email: userData.email,
          password: userData.password,
          otp,
        },
      },
    );

    if (!res.success) {
      onError(res.msg || "Invalid verification code");
      setLoading(false);
      return;
    }

    onSuccess("Account created successfully! Welcome to Nexus.");
    if (res.data?.token) {
      useAuthStore.getState().setAuth(res.data.token, res.data.user);
    }
    setTimeout(() => {
      router.push("/auth/device-setup");
    }, 1500);
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <p className="text-xs text-purple-200/80 text-center mb-1 leading-relaxed">
        Enter the 6-digit verification code sent to <br />
        <span className="text-brand-glow font-medium">{userData.email}</span>
        <span className="block text-[11px] text-purple-300/60 mt-1">
          (Can&apos;t find it? Be sure to check your{" "}
          <span className="text-status-offline/50 font-bold">SPAM</span> or junk
          folder)
        </span>
      </p>

      <InputEl
        type="Basic"
        placeholder="000000"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
        className={`${inputStyle} text-center tracking-widest text-lg font-mono`}
      />

      <button
        type="submit"
        disabled={loading}
        className="w-full mt-2 py-2.5 bg-brand-base/20 hover:bg-purple-600/30 border border-brand-glow/10 text-brand-glow font-medium rounded-xl transition cursor-pointer disabled:opacity-50"
      >
        {loading ? "Verifying..." : "Verify OTP"}
      </button>
      {/* Live Countdown / Resend Button */}
      <div className="text-center text-xs text-purple-200/80 pt-1">
        {countdown > 0 ? (
          <span>
            Resend code in{" "}
            <strong className="text-brand-glow font-mono">{countdown}s</strong>
          </span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="text-purple-300 hover:text-brand-glow underline cursor-pointer disabled:opacity-50"
          >
            {resending ? "Sending..." : "Resend Code"}
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onBack}
        className="text-xs text-purple-300 hover:text-brand-glow underline text-center cursor-pointer pt-2"
      >
        ← Back to edit details
      </button>
    </form>
  );
};
