"use client";

import Link from "next/link";
import { ArrowUpRight, Laptop, Lock, ShieldCheck } from "lucide-react";
import type { Device } from "@/store/types/deviceStore.types";

export default function DashboardDeviceCard({ device }: { device: Device }) {
  const locked = Boolean(device.hasPin && !device.isUnlocked);
  const ready = Boolean(device.online && device.service && !locked);
  const isReconnecting = !device.online && device.status === "reconnecting";

  return (
    <article className="group flex flex-col gap-3 rounded-xl px-3 py-3.5 transition-colors hover:bg-brand-glow/[0.035] sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-brand-glow/[0.1] text-brand-glow/70">
          <Laptop size={16} strokeWidth={1.7} />
          <span
            className={`absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full ring-2 ring-brand-base ${
              device.online
                ? "bg-status-online"
                : isReconnecting
                  ? "animate-pulse bg-status-sudo"
                  : "bg-brand-glow/25"
            }`}
          />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-medium text-brand-glow">
              {device.deviceName || device.name || "Nexus device"}
            </h3>
            <span className="hidden text-[10px] font-medium text-brand-glow/38 sm:inline">
              {device.online
                ? "Online"
                : isReconnecting
                  ? "Reconnecting"
                  : "Offline"}
            </span>
          </div>
          <p className="mt-0.5 truncate font-mono text-[11px] text-brand-glow/38">
            {device.ipAddress || device.id.slice(0, 12)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 pl-12 sm:pl-0">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-brand-glow/45">
          {locked ? (
            <>
              <Lock size={12} className="text-status-offline/80" />
              <span>Locked</span>
            </>
          ) : (
            <>
              <ShieldCheck
                size={12}
                className={
                  device.online ? "text-status-online" : "text-brand-glow/30"
                }
              />
              <span>{device.service ? "Ready" : "Paused"}</span>
            </>
          )}
        </span>

        <div className="flex items-center gap-1">
          {ready && (
            <Link
              href="/chat"
              className="rounded-md px-2.5 py-1 text-[11px] font-medium text-brand-glow/70 transition hover:bg-brand-glow/[0.08] hover:text-brand-glow"
            >
              Chat
            </Link>
          )}
          <Link
            href={`/devices/${device.id}`}
            aria-label={`Settings for ${device.deviceName || device.name || "device"}`}
            className="flex h-7 w-7 items-center justify-center rounded-md text-brand-glow/40 transition hover:bg-brand-glow/[0.08] hover:text-brand-glow"
          >
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
