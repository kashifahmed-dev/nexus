"use client";

import type React from "react";
import { IconKey } from "@tabler/icons-react";

interface DeviceSecurityCardProps {
  hasPin: boolean;
  isLocked: boolean;
  showPinForm: boolean;
  newPin: string;
  savingPin: boolean;
  changePinAlert: string;
  changePinMsg: string;
  isChangePinError: "success" | "error" | "";
  onShowPinForm: () => void;
  onCancelPinForm: () => void;
  onNewPinChange: (value: string) => void;
  onPinSubmit: (e: React.SubmitEvent) => void;
  onToggleLock: () => void;
}

export default function DeviceSecurityCard({
  hasPin,
  isLocked,
  showPinForm,
  newPin,
  savingPin,
  changePinAlert,
  changePinMsg,
  isChangePinError,
  onShowPinForm,
  onCancelPinForm,
  onNewPinChange,
  onPinSubmit,
  onToggleLock,
}: DeviceSecurityCardProps) {
  return (
    <section className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <IconKey size={16} className="text-brand-glow" />
          <h2 className="text-sm font-semibold text-brand-glow">
            Security & PIN
          </h2>
        </div>
        <span
          className={`rounded-md border px-2 py-0.5 text-[11px] transition-colors ${
            isChangePinError === "error"
              ? "border-status-offline/40 bg-status-offline/15 text-status-offline"
              : isChangePinError === "success"
                ? "border-status-online/40 bg-status-online/15 text-status-online"
                : "border-brand-border/40 bg-brand-base text-brand-glow/75"
          }`}
        >
          {changePinAlert || (hasPin ? "PIN Set" : "No PIN")}
        </span>
      </div>

      <p
        className={`text-xs transition-colors ${
          isChangePinError === "error"
            ? "text-status-offline"
            : isChangePinError === "success"
              ? "text-status-online"
              : "text-brand-glow/65"
        }`}
      >
        {changePinMsg ||
          "Your 4-digit PIN locks remote tool execution and private screen captures on this PC."}
      </p>

      {!showPinForm ? (
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onShowPinForm}
            className="rounded-xl border border-brand-border/60 bg-brand-card px-3.5 py-2 text-xs font-medium text-brand-glow transition hover:border-brand hover:text-brand-glow cursor-pointer"
          >
            {hasPin ? "Change PIN" : "Set PIN"}
          </button>
          <button
            type="button"
            onClick={onToggleLock}
            className="rounded-xl border border-brand-border/40 px-3.5 py-2 text-xs font-medium text-brand-glow/75 transition hover:bg-brand-overlay/50 hover:text-brand-glow cursor-pointer"
          >
            {isLocked ? "Unlock Now" : "Lock Now"}
          </button>
        </div>
      ) : (
        <form onSubmit={onPinSubmit} className="mt-4 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              autoComplete="off"
              autoCorrect="off"
              value={newPin}
              onChange={(e) =>
                onNewPinChange(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
              placeholder="Enter 4-digit PIN"
              className="flex-1 rounded-xl border border-brand-border/50 bg-brand-card px-3.5 py-2 text-sm tracking-widest text-brand-glow outline-none transition focus:border-brand"
            />
            <button
              type="submit"
              disabled={newPin.length !== 4 || savingPin}
              className="rounded-xl border border-brand/50 bg-brand/25 px-3.5 py-2 text-xs font-semibold text-brand-glow transition hover:bg-brand/40 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              {savingPin ? "Saving..." : "Save PIN"}
            </button>
            <button
              type="button"
              onClick={onCancelPinForm}
              className="rounded-xl border border-brand-border/40 px-3 py-2 text-xs text-brand-glow/65 transition hover:text-brand-glow cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
