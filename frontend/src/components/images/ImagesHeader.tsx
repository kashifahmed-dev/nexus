"use client";

import { IconLock, IconRefresh } from "@tabler/icons-react";
import type { Device } from "@/store/types/deviceStore.types";

interface ImagesHeaderProps {
  devices: Device[];
  activeDevice: Device | null;
  isLocked: boolean;
  loading: boolean;
  onSelectDevice: (deviceId: string) => void;
  onUnlockDevice: (device: Device) => void;
  onRefresh: () => void;
}

export default function ImagesHeader({
  devices,
  activeDevice,
  isLocked,
  loading,
  onSelectDevice,
  onUnlockDevice,
  onRefresh,
}: ImagesHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-brand-glow">
          Local Screenshots
        </h1>
        <p className="mt-1 text-xs text-brand-glow/65">
          Stored privately on{" "}
          <span className="text-brand-glow">
            {activeDevice?.deviceName || "your PC"}
          </span>{" "}
          — loaded 10 at a time on demand.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {devices.length > 0 && (
          <select
            aria-label="Select device"
            value={activeDevice?.id ?? ""}
            onChange={(e) => onSelectDevice(e.target.value)}
            className="rounded-xl border border-brand-border/60 bg-brand-surface px-3 py-2 text-xs font-medium text-brand-glow outline-none transition hover:border-brand focus:border-brand cursor-pointer"
          >
            {devices.map((device) => (
              <option
                key={device.id}
                value={device.id}
                className="bg-brand-surface text-brand-glow"
              >
                {device.deviceName}
                {device.online
                  ? " (Online)"
                  : device.status === "reconnecting"
                    ? " (Reconnecting)"
                    : " (Offline)"}
              </option>
            ))}
          </select>
        )}

        {activeDevice && isLocked && (
          <button
            type="button"
            onClick={() => onUnlockDevice(activeDevice)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-status-offline/40 bg-status-offline/15 px-3.5 py-2 text-xs font-medium text-status-offline transition hover:bg-status-offline/25 cursor-pointer"
          >
            <IconLock size={14} />
            <span>Unlock Device</span>
          </button>
        )}

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border/60 bg-brand-surface px-3.5 py-2 text-xs font-medium text-brand-glow/90 transition hover:border-brand hover:text-brand-glow cursor-pointer"
        >
          <IconRefresh size={14} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>
    </div>
  );
}
