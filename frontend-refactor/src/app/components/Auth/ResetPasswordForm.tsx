"use client";
import React, { useState } from "react";
import { IconMail, IconSend } from "@tabler/icons-react";
import { InputEl } from "./InputEl";
import { apiRequest } from "@/lib/api";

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
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    onError(null);
    onSuccess(null);
    setLoading(true);

    if (!email) {
      onError("Please enter your email");
      setLoading(false);
      return;
    }

    const res = await apiRequest("/auth/send-otp", {
      method: "POST",
      body: { email, type: "reset" },
    });

    if (!res.success) {
      onError(res.msg || "Failed to send reset link");
      setLoading(false);
      return;
    }

    onSuccess(`Reset code sent to ${email}. Check your inbox.`);
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <InputEl
        type="Basic"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        icon={<IconMail size={18} />}
      />

      <div className="flex justify-between items-center text-xs pt-1">
        <button
          type="button"
          onClick={onBackToLogin}
          className="text-purple-300 hover:text-white underline cursor-pointer"
        >
          Remember password? Login
        </button>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full mt-4 py-2.5 bg-black/20 hover:bg-purple-600/30 border border-white/10 text-white font-medium rounded-xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
      >
        <span>{loading ? "Sending..." : "Send Reset Link"}</span>
        <IconSend size={18} className={loading ? "animate-pulse" : ""} />
      </button>
    </form>
  );
};
