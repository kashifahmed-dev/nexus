"use client";
import React from "react";
import { IconUser } from "@tabler/icons-react";
import { inputStyle } from "../InputEl";

export type TextInputProps = {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  icon?: React.ReactNode;
  autoComplete?: string;
};

export const TextInput = ({
  value,
  onChange,
  placeholder = "",
  disabled = false,
  className = "",
  icon = <IconUser size={18} />,
  autoComplete = "name",
}: TextInputProps) => {
  return (
    <div className="relative flex items-center w-full">
      {icon && (
        <span className="absolute left-3 text-purple-300/60 pointer-events-none flex items-center">
          {icon}
        </span>
      )}
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={autoComplete}
        className={`${inputStyle} ${icon ? "pl-10" : ""} ${className}`}
      />
    </div>
  );
};
