"use client";
import React from "react";

export type InputElProps = {
  type: "Basic" | "Sensitive";
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  className?: string;
  icon?: React.ReactNode;
};

export const inputStyle =
  "w-full bg-brand-base/75 border border-brand-border/45 rounded-xl px-4 py-2.5 text-base sm:text-sm text-brand-glow placeholder-purple-200/40 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition [color-scheme:dark]";

export const InputEl = ({
  type,
  placeholder = "",
  value,
  onChange,
  className = inputStyle,
  icon,
}: InputElProps) => {
  return (
    <div className="relative flex items-center w-full">
      {icon && (
        <span className="absolute left-3 text-purple-300/60 pointer-events-none flex items-center">
          {icon}
        </span>
      )}
      <input
        type={type === "Basic" ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`${className} ${icon ? "pl-10" : ""}`}
      />
    </div>
  );
};
