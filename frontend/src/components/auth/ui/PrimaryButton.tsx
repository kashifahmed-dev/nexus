"use client";
import React from "react";

export type PrimaryButtonProps = {
  label: string;
  loadingText?: string;
  loading?: boolean;
  disabled?: boolean;
  type?: "submit" | "button";
  onClick?: () => void;
  icon?: React.ReactNode;
  className?: string;
  variant?: "ghost" | "solid";
};

export const PrimaryButton = ({
  label,
  loadingText,
  loading = false,
  disabled = false,
  type = "submit",
  onClick,
  icon,
  className = "",
  variant = "ghost",
}: PrimaryButtonProps) => {
  const baseStyles =
    variant === "solid"
      ? "w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-brand-glow font-medium rounded-xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-lg shadow-purple-600/20"
      : "w-full py-2.5 bg-brand-base/20 hover:bg-purple-600/30 border border-brand-glow/10 text-brand-glow font-medium rounded-xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50";

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${baseStyles} ${className}`}
    >
      <span>{loading ? (loadingText || label) : label}</span>
      {icon && <span className={loading ? "animate-pulse" : ""}>{icon}</span>}
    </button>
  );
};
