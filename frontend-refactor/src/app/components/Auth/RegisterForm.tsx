"use client";
import React, { useState } from "react";
import {
  IconEye,
  IconEyeClosed,
  IconLock,
  IconMail,
  IconSend,
  IconUser,
} from "@tabler/icons-react";
import { InputEl, inputStyle } from "./InputEl";
import { SocialButtons } from "./SocialButtons";
import { apiRequest } from "@/lib/api";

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
  const [isVisible, setIsVisible] = useState(false);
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
        <InputEl
          type="Basic"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          icon={<IconUser size={18} />}
        />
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
          <span>Have Account?</span>
          <button
            type="button"
            onClick={onToggle}
            className="text-brand-hover hover:text-brand-glow transition cursor-pointer"
          >
            Login
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-4">
        <input
          type="text"
          readOnly
          value={
            loading ? "Sending OTP code..." : "Take me to the Nexus Universe"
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
