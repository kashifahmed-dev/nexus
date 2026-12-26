"use client";

import Link from "next/link";
import { Check, Command, Cpu, Wifi, WifiOff } from "lucide-react";

export default function DashboardShortcuts({
  onlineDevices,
}: {
  onlineDevices: number;
}) {
  return (
    <section className="mt-8 rounded-2xl border border-brand-glow/[0.08] bg-brand-glow/[0.02] p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-brand-glow/35">
            Shortcuts
          </p>
          <h2 className="mt-1 text-base font-semibold text-brand-glow">
            Keep moving
          </h2>
          <p className="mt-1 text-xs text-brand-glow/40">
            Jump straight to the tools you use most.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Link
            href="/chat"
            className="flex items-center gap-2 rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.025] px-3 py-2.5 text-xs text-brand-glow/65 transition hover:bg-brand-glow/[0.06] hover:text-brand-glow"
          >
            <Command size={14} /> Chat
          </Link>
          <Link
            href="/devices"
            className="flex items-center gap-2 rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.025] px-3 py-2.5 text-xs text-brand-glow/65 transition hover:bg-brand-glow/[0.06] hover:text-brand-glow"
          >
            <Cpu size={14} /> Devices
          </Link>
          <Link
            href="/images"
            className="flex items-center gap-2 rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.025] px-3 py-2.5 text-xs text-brand-glow/65 transition hover:bg-brand-glow/[0.06] hover:text-brand-glow"
          >
            <Check size={14} /> Screenshots
          </Link>
          <Link
            href="/mcp"
            className="flex items-center gap-2 rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.025] px-3 py-2.5 text-xs text-brand-glow/65 transition hover:bg-brand-glow/[0.06] hover:text-brand-glow"
          >
            <Wifi size={14} /> MCP access
          </Link>
        </div>
      </div>
      <div className="mt-5 flex items-center gap-2 border-t border-brand-glow/[0.06] pt-4 text-[10px] text-brand-glow/35">
        {onlineDevices > 0 ? (
          <Wifi size={12} className="text-status-online" />
        ) : (
          <WifiOff size={12} />
        )}
        {onlineDevices > 0
          ? `${onlineDevices} device${onlineDevices === 1 ? "" : "s"} reporting live status`
          : "No devices currently reporting live status"}
      </div>
    </section>
  );
}
