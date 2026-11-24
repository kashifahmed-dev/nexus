"use client";
import React from "react";
import { IconMail } from "@tabler/icons-react";
import { inputStyle } from "../InputEl";

export type EmailInputProps = {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  autoComplete?: string;
};

export const EmailInput = ({
  value,
  onChange,
  placeholder = "Email",
  disabled = false,
  className = "",
  autoComplete = "email",
}: EmailInputProps) => {
  return (
    <div className="relative flex items-center w-full">
      <span className="absolute left-3 text-purple-300/60 pointer-events-none flex items-center">
        <IconMail size={18} />
      </span>
      <input
        type="email"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={autoComplete}
        className={`${inputStyle} pl-10 ${className}`}
      />
    </div>
  );
};
