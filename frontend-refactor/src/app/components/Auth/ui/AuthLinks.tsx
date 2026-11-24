"use client";
import React from "react";

export type AuthLinksProps = {
  leftText?: string;
  leftAction?: string;
  onLeftClick?: () => void;
  rightAction?: string;
  onRightClick?: () => void;
  className?: string;
};

export const AuthLinks = ({
  leftText,
  leftAction,
  onLeftClick,
  rightAction,
  onRightClick,
  className = "",
}: AuthLinksProps) => {
  return (
    <div className={`flex justify-between items-center text-xs pt-2 ${className}`}>
      {leftAction ? (
        <div className="flex items-center gap-1 text-purple-200/80">
          {leftText && <span>{leftText}</span>}
          <button
            type="button"
            onClick={onLeftClick}
            className="text-brand-hover hover:text-brand-glow transition cursor-pointer"
          >
            {leftAction}
          </button>
        </div>
      ) : (
        <div />
      )}

      {rightAction && (
        <button
          type="button"
          onClick={onRightClick}
          className="text-brand-glow hover:text-brand-hover transition cursor-pointer"
        >
          {rightAction}
        </button>
      )}
    </div>
  );
};
