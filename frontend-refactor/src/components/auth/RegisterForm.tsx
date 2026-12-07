"use client";
import React, { useState } from "react";
import { SocialButtons } from "./SocialButtons";
import { apiRequest } from "@/lib/api";
import {
  AgentSubmitBar,
  AuthLinks,
  EmailInput,
  PasswordInput,
  TextInput,
} from "./ui";

type RegisterFormProps = {
  onToggle?: () => void;
  onOtpSent: (data: {
    name: string;
    email: string;
    password: string;
    retrySeconds: number;
  }) => void;
  onError: (msg: string | null) => void;
  onSuccess: (msg: string | null) => void;
};

export const RegisterForm = ({
  onToggle,
  onOtpSent,
  onError,
  onSuccess,
}: RegisterFormProps) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    onError(null);
    onSuccess(null);
    setLoading(true);

    if (!name || !email || !password) {
      onError("Please fill in all fields (Name, Email, Password)");
      setLoading(false);
      return;
    }

    const res = await apiRequest<{ retryAfterSeconds: number }>(
      "/auth/send-otp",
      {
        method: "POST",
        body: { email, type: "register" },
      },
    );
    const retrySeconds = res.data?.retryAfterSeconds || 60;
    if (!res.success) {
      onError(res.msg || "Failed to send OTP code");
      setLoading(false);
      return;
    }
    onSuccess(`Verification code sent to ${email}`);
    onOtpSent({
      name,
      email,
      password,
      retrySeconds,
    });
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-col gap-3">
        <TextInput
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <EmailInput value={email} onChange={(e) => setEmail(e.target.value)} />
        <PasswordInput
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>

      <AuthLinks
        leftText="Already have an account?"
        leftAction="Login"
        onLeftClick={onToggle}
      />

      <AgentSubmitBar
        prompt="Take me to the Nexus Universe"
        loadingText="Sending OTP code..."
        loading={loading}
      />

      <SocialButtons />
    </form>
  );
};
