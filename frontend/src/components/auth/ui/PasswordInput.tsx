"use client";
import React, { useState } from "react";
import { IconLock, IconEye, IconEyeClosed } from "@tabler/icons-react";
import { inputStyle } from "../InputEl";

export type PasswordInputProps = {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  autoComplete?: string;
};

export const PasswordInput = ({
  value,
  onChange,
  placeholder = "Password",
  disabled = false,
  className = "",
  autoComplete = "current-password",
}: PasswordInputProps) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="relative flex items-center w-full">
      <span className="absolute left-3 text-purple-300/60 pointer-events-none flex items-center">
        <IconLock size={18} />
      </span>
      <input
        type={isVisible ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={autoComplete}
        className={`${inputStyle} pl-10 pr-10 ${className}`}
      />
      <button
        type="button"
        onClick={() => setIsVisible((prev) => !prev)}
        aria-label={isVisible ? "Hide password" : "Show password"}
        className="absolute right-3 cursor-pointer text-purple-300/60 hover:text-brand-glow transition flex items-center"
      >
        {isVisible ? <IconEye size={18} /> : <IconEyeClosed size={18} />}
      </button>
    </div>
  );
};
