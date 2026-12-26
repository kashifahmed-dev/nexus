"use client";

import type React from "react";
import { IconEdit } from "@tabler/icons-react";

interface DeviceGeneralCardProps {
  deviceName: string;
  nameChanged: boolean;
  savingName: boolean;
  nameFeedback: { type: "success" | "error"; msg: string } | null;
  onNameChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function DeviceGeneralCard({
  deviceName,
  nameChanged,
  savingName,
  nameFeedback,
  onNameChange,
  onSubmit,
}: DeviceGeneralCardProps) {
  return (
    <section className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5">
      <div className="mb-4 flex items-center gap-2">
        <IconEdit size={16} className="text-brand-glow" />
        <h2 className="text-sm font-semibold text-brand-glow">General</h2>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-xs text-brand-glow/65">
          <span>Device Name</span>
          <input
            type="text"
            value={deviceName}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="My Workstation"
            className="rounded-xl border border-brand-border/50 bg-brand-card px-3.5 py-2.5 text-sm text-brand-glow outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/25"
          />
        </label>

        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-xs ${
              nameFeedback?.type === "error"
                ? "text-status-offline"
                : "text-status-online"
            }`}
          >
            {nameFeedback?.msg ?? ""}
          </span>
          <button
            type="submit"
            disabled={!nameChanged || savingName}
            className="rounded-xl border border-brand/50 bg-brand/20 px-4 py-2 text-xs font-medium text-brand-glow transition hover:bg-brand/35 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            {savingName ? "Saving..." : "Save Name"}
          </button>
        </div>
      </form>
    </section>
  );
}
