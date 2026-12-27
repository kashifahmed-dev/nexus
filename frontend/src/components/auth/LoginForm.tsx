"use client";
import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { SocialButtons } from "./SocialButtons";
import { apiRequest } from "@/lib/api";
import { useAuthStore } from "@/store/userData.store";
import { AgentSubmitBar, AuthLinks, EmailInput, PasswordInput } from "./ui";

type LoginFormProps = {
  onToggle?: () => void;
  onForgotPassword?: () => void;
  onError: (msg: string | null) => void;
  onSuccess: (msg: string | null) => void;
};

export const LoginForm = ({
  onToggle,
  onForgotPassword,
  onError,
  onSuccess,
}: LoginFormProps) => {
  const router = useRouter();
  const searchParam = useSearchParams();
  const rawNext = searchParam.get("next") ?? "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    onError(null);
    onSuccess(null);
    setLoading(true);

    if (!email || !password) {
      onError("Please enter both email and password");
      setLoading(false);
      return;
    }

    const res = await apiRequest<{
      token: string;
      user: { id: string; name: string; email: string; role?: string };
    }>("/auth/login", {
      method: "POST",
      body: { email, password },
    });

    if (!res.success) {
      onError(res.msg || "Invalid email or password");
      setLoading(false);
      return;
    }

    if (res.data?.token) {
      onSuccess("Login Successful! Welcome back.");
      console.log("USER: ", res.data.user);
      useAuthStore.getState().setAuth(res.data.token, res.data.user);
      setTimeout(() => {
        router.push(
          rawNext.startsWith("/") && !rawNext.startsWith("//")
            ? rawNext
            : "/dashboard",
        );
      }, 1500);
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-col gap-3">
        <EmailInput value={email} onChange={(e) => setEmail(e.target.value)} />
        <PasswordInput
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>

      <AuthLinks
        leftText="No Account?"
        leftAction="Register"
        onLeftClick={onToggle}
        rightAction="Forgot Password?"
        onRightClick={onForgotPassword}
      />

      <AgentSubmitBar
        prompt="Hey Nexus, Let me log in"
        loadingText="Authenticating with Nexus..."
        loading={loading}
      />

      <SocialButtons />
    </form>
  );
};
