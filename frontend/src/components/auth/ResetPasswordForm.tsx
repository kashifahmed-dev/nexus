"use client";
import React, { useState, useEffect } from "react";
import { IconKey, IconSend } from "@tabler/icons-react";
import { apiRequest } from "@/lib/api";
import {
  EmailInput,
  PasswordInput,
  TextInput,
  AuthLinks,
  PrimaryButton,
} from "./ui";

type ResetPasswordFormProps = {
  onBackToLogin?: () => void;
  onError: (msg: string | null) => void;
  onSuccess: (msg: string | null) => void;
};

export const ResetPasswordForm = ({
  onBackToLogin,
  onError,
  onSuccess,
}: ResetPasswordFormProps) => {
  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Resend cooldown timer
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // Step 1: Request OTP code
  const handleSendOtp = async (e?: React.SyntheticEvent) => {
    if (e) e.preventDefault();
    onError(null);
    onSuccess(null);

    if (!email) {
      onError("Please enter your email");
      return;
    }

    setLoading(true);
    const res = await apiRequest<{
      retryAfterSeconds?: number;
      alreadySent?: boolean;
    }>("/auth/send-otp", {
      method: "POST",
      body: { email, type: "reset" },
    });
    setLoading(false);

    // If code is already active in Redis during cooldown, allow moving to reset step
    if (!res.success && !res.data?.alreadySent) {
      onError(res.msg || "Failed to send reset link");
      return;
    }

    setCountdown(res.data?.retryAfterSeconds || 60);
    onSuccess(
      res.msg ||
        `Reset code sent to ${email}. Check your inbox or spam folder.`,
    );
    setStep("reset");
  };

  // Step 2: Submit OTP & New Password
  const handleResetPassword = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    onError(null);
    onSuccess(null);

    if (!otp || otp.length < 6) {
      onError("Please enter the complete 6-digit verification code");
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      onError("New password must be at least 6 characters long");
      return;
    }

    if (newPassword !== confirmPassword) {
      onError("Passwords do not match!");
      return;
    }

    setLoading(true);
    const res = await apiRequest("/auth/reset-password", {
      method: "POST",
      body: { email, otp, newPassword },
    });
    setLoading(false);

    if (!res.success) {
      onError(res.msg || "Failed to reset password");
      return;
    }

    onSuccess("Password reset successfully! Redirecting to login...");
    setTimeout(() => {
      onBackToLogin?.();
    }, 1500);
  };

  // Step 1 UI
  if (step === "request") {
    return (
      <form onSubmit={handleSendOtp} className="flex flex-col gap-3">
        <EmailInput value={email} onChange={(e) => setEmail(e.target.value)} />

        <AuthLinks
          leftAction="Remember password? Login"
          onLeftClick={onBackToLogin}
        />

        <PrimaryButton
          label="Send Reset Link"
          loadingText="Sending..."
          loading={loading}
          icon={<IconSend size={18} />}
        />
      </form>
    );
  }

  // Step 2 UI
  return (
    <form onSubmit={handleResetPassword} className="flex flex-col gap-3">
      <p className="text-xs text-purple-200/80 text-center mb-1 leading-relaxed">
        Enter the 6-digit code sent to <br />
        <span className="text-brand-glow font-medium">{email}</span>
        <span className="block text-[11px] text-purple-300/60 mt-1">
          (Check your spam or promotions folder if needed)
        </span>
      </p>

      <TextInput
        placeholder="6-digit verification code"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
        icon={<IconKey size={18} />}
      />

      <PasswordInput
        placeholder="New Password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        autoComplete="new-password"
      />

      <PasswordInput
        placeholder="Confirm New Password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        autoComplete="new-password"
      />

      <div className="flex justify-between items-center text-xs pt-1">
        <button
          type="button"
          onClick={() => setStep("request")}
          className="text-purple-300 hover:text-brand-glow transition cursor-pointer"
        >
          ← Back
        </button>

        <button
          type="button"
          disabled={countdown > 0 || loading}
          onClick={() => handleSendOtp()}
          className="text-purple-300 hover:text-brand-glow disabled:text-purple-300/40 transition cursor-pointer disabled:cursor-not-allowed"
        >
          {countdown > 0 ? `Resend code (${countdown}s)` : "Resend code"}
        </button>
      </div>

      <PrimaryButton
        label="Reset Password"
        loadingText="Resetting..."
        loading={loading}
        variant="solid"
      />
    </form>
  );
};
