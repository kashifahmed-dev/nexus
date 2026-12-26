"use client";

import Link from "next/link";
import { ArrowRight, Laptop, Plus, RefreshCw } from "lucide-react";
import type { Device } from "@/store/types/deviceStore.types";
import DashboardDeviceCard from "./DashboardDeviceCard";

interface DashboardDevicesSectionProps {
  devices: Device[];
  isDeviceLoading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  onPairDevice: () => void;
}

export default function DashboardDevicesSection({
  devices,
  isDeviceLoading,
  refreshing,
  onRefresh,
  onPairDevice,
}: DashboardDevicesSectionProps) {
  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-brand-glow/35">
            Fleet
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-brand-glow">
            Your devices
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh dashboard data"
            disabled={refreshing}
            className="inline-flex size-9 items-center justify-center rounded-xl border border-brand-glow/[0.08] text-brand-glow/45 transition hover:bg-brand-glow/[0.06] hover:text-brand-glow disabled:opacity-40"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
          </button>
          <Link
            href="/devices"
            className="inline-flex items-center gap-1.5 text-xs text-brand-glow/50 transition hover:text-brand-glow"
          >
            Manage <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {isDeviceLoading && devices.length === 0 ? (
        <div className="flex min-h-44 items-center justify-center rounded-2xl border border-brand-glow/[0.08] bg-brand-glow/[0.02] text-sm text-brand-glow/40">
          Loading connected devices…
        </div>
      ) : devices.length === 0 ? (
        <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-brand-glow/[0.13] bg-brand-glow/[0.02] px-6 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl border border-brand-glow/10 bg-brand-glow/[0.04] text-brand-glow/65">
            <Laptop size={20} />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-brand-glow">
            Connect your first device
          </h3>
          <p className="mt-1.5 max-w-sm text-xs leading-5 text-brand-glow/45">
            Pair the Nexus companion to run commands, inspect your system, and
            control your PC from chat.
          </p>
          <button
            type="button"
            onClick={onPairDevice}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-glow px-3.5 py-2 text-xs font-semibold text-brand-base transition hover:bg-brand-glow/85"
          >
            <Plus size={14} /> Start device setup
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {devices.slice(0, 4).map((device) => (
            <DashboardDeviceCard key={device.id} device={device} />
          ))}
        </div>
      )}
      {devices.length > 4 && (
        <Link
          href="/devices"
          className="mt-3 inline-flex items-center gap-1 text-xs text-brand-glow/45 hover:text-brand-glow"
        >
          View all {devices.length} devices <ArrowRight size={13} />
        </Link>
      )}
    </section>
  );
}
