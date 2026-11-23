"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  IconEye,
  IconEyeClosed,
  IconLock,
  IconMail,
  IconSend,
} from "@tabler/icons-react";
import { InputEl, inputStyle } from "./InputEl";
import { SocialButtons } from "./SocialButtons";
import { apiRequest } from "@/lib/api";
import { useAuthStore } from "@/store/userData.store";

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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isVisible, setIsVisible] = useState(false);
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
      useAuthStore.getState().setAuth(res.data.token, res.data.user);
      setTimeout(() => {
        router.push("/dashboard");
      }, 1500);
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-col gap-3">
        <InputEl
          type="Basic"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          icon={<IconMail size={18} />}
        />
        <div className="relative flex items-center">
          <InputEl
            type={isVisible ? "Basic" : "Sensitive"}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${inputStyle} pr-10`}
            icon={<IconLock size={18} />}
          />
          <span
            onClick={() => setIsVisible(!isVisible)}
            className="absolute right-3 cursor-pointer text-purple-300/60 hover:text-white transition"
          >
            {isVisible ? <IconEye size={18} /> : <IconEyeClosed size={18} />}
          </span>
        </div>
      </div>

      <div className="flex justify-between items-center text-xs pt-2">
        <div className="flex items-center gap-1 text-purple-200/80">
          <span>No Account?</span>
          <button
            type="button"
            onClick={onToggle}
            className="text-brand-hover hover:text-brand-glow transition cursor-pointer"
          >
            Register
          </button>
        </div>
        <button
          type="button"
          onClick={onForgotPassword}
          className="text-brand-glow hover:text-brand-hover transition cursor-pointer"
        >
          Forget Password?
        </button>
      </div>

      <div className="flex items-center gap-2 mt-4">
        <input
          type="text"
          readOnly
          value={
            loading
              ? "Authenticating with Nexus..."
              : "Hey Nexus, Let me log in"
          }
          className="flex-1 bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-sm text-purple-200/90 outline-none select-none cursor-pointer"
        />
        <button
          type="submit"
          disabled={loading}
          className="p-2.5 bg-black/20 hover:bg-purple-600/30 border border-white/10 text-white rounded-lg transition flex items-center justify-center cursor-pointer disabled:opacity-50"
        >
          <IconSend size={18} className={loading ? "animate-pulse" : ""} />
        </button>
      </div>

      <SocialButtons />
    </form>
  );
};
