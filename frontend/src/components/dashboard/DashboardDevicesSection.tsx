"use client";

import Link from "next/link";
import { ArrowRight, Laptop, Plus } from "lucide-react";
import type { Device } from "@/store/types/deviceStore.types";
import DashboardDeviceCard from "./DashboardDeviceCard";

interface DashboardDevicesSectionProps {
  devices: Device[];
  isDeviceLoading: boolean;
  onPairDevice: () => void;
}

export default function DashboardDevicesSection({
  devices,
  isDeviceLoading,
  onPairDevice,
}: DashboardDevicesSectionProps) {
  return (
    <section aria-label="Connected fleet">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <div>
          <p className="text-[10px] font-medium tracking-[0.18em] text-brand-glow/35 uppercase">
            Fleet
          </p>
          <h2 className="mt-1 text-base font-semibold tracking-tight text-brand-glow">
            Connected workstations
          </h2>
        </div>

        <Link
          href="/devices"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-glow/45 transition hover:text-brand-glow"
        >
          Manage <ArrowRight size={12} />
        </Link>
      </div>

      {isDeviceLoading && devices.length === 0 ? (
        <div className="space-y-2 border-t border-brand-glow/[0.07] pt-3">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-brand-glow/[0.03]"
            />
          ))}
        </div>
      ) : devices.length === 0 ? (
        <div className="flex flex-col items-start gap-3 border-t border-brand-glow/[0.07] py-7">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-brand-glow/[0.1] text-brand-glow/55">
            <Laptop size={18} />
          </div>
          <div>
            <h3 className="text-sm font-medium text-brand-glow">
              No devices paired yet
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-brand-glow/45">
              Connect a Windows PC with the Nexus Companion app to run commands
              and capture screens.
            </p>
          </div>
          <button
            type="button"
            onClick={onPairDevice}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-glow px-3.5 py-2 text-xs font-semibold text-brand-base transition hover:bg-brand-glow/85 cursor-pointer"
          >
            <Plus size={14} /> Pair first PC
          </button>
        </div>
      ) : (
        <div className="divide-y divide-brand-glow/[0.06] border-y border-brand-glow/[0.08]">
          {devices.slice(0, 5).map((device) => (
            <DashboardDeviceCard key={device.id} device={device} />
          ))}
        </div>
      )}

      {devices.length > 5 && (
        <Link
          href="/devices"
          className="mt-3 inline-flex items-center gap-1 text-[11px] text-brand-glow/45 transition hover:text-brand-glow"
        >
          View all {devices.length} devices <ArrowRight size={12} />
        </Link>
      )}
    </section>
  );
}
