"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Laptop, ShieldCheck } from "lucide-react";
import type { Device } from "@/store/types/deviceStore.types";

export default function DashboardDeviceCard({ device }: { device: Device }) {
  const ready = device.online && device.service && device.isUnlocked;
  const isReconnecting = !device.online && device.status === "reconnecting";

  return (
    <article className="group rounded-2xl border border-brand-glow/[0.08] bg-brand-glow/[0.025] p-4 transition hover:border-brand-glow/[0.16] hover:bg-brand-glow/[0.04]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand-glow/10 bg-brand-glow/[0.045] text-brand-glow/75">
            <Laptop size={18} strokeWidth={1.7} />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-brand-glow">
              {device.deviceName || device.name || "Nexus device"}
            </h3>
            <p className="mt-1 truncate text-xs text-brand-glow/40">
              {device.ipAddress || `Device ${device.id.slice(0, 8)}`}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-medium ${
            device.online
              ? "border-status-online/20 bg-status-online/[0.08] text-status-online"
              : isReconnecting
                ? "border-status-sudo/20 bg-status-sudo/[0.08] text-status-sudo"
                : "border-brand-glow/10 bg-brand-glow/[0.04] text-brand-glow/45"
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${
              device.online
                ? "bg-status-online"
                : isReconnecting
                  ? "animate-pulse bg-status-sudo"
                  : "bg-brand-glow/30"
            }`}
          />
          {device.online
            ? "Online"
            : isReconnecting
              ? "Reconnecting"
              : "Offline"}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-brand-glow/[0.07] pt-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-brand-glow/45">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`size-1.5 rounded-full ${device.service ? "bg-status-online" : "bg-status-sudo"}`}
            />
            {device.service ? "Service ready" : "Service off"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck
              size={12}
              className={
                device.isUnlocked ? "text-status-online" : "text-brand-glow/30"
              }
            />
            {device.isUnlocked ? "Unlocked" : "Locked"}
          </span>
        </div>
        <Link
          href={`/devices/${device.id}`}
          aria-label={`Open settings for ${device.deviceName || device.name || "device"}`}
          className="rounded-lg p-1.5 text-brand-glow/40 transition hover:bg-brand-glow/[0.07] hover:text-brand-glow"
        >
          <ArrowUpRight size={15} />
        </Link>
      </div>
      {ready && (
        <Link
          href="/chat"
          className="mt-3 flex items-center justify-between rounded-xl border border-brand-glow/[0.08] bg-brand-glow/[0.04] px-3 py-2 text-xs text-brand-glow/70 transition hover:bg-brand-glow/[0.08] hover:text-brand-glow"
        >
          Ready to run commands <ArrowRight size={13} />
        </Link>
      )}
    </article>
  );
}
