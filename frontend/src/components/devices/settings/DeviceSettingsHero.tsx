"use client";

import {
  IconDeviceDesktop,
  IconLock,
  IconLockOpen,
  IconWifi,
  IconWifiOff,
} from "@tabler/icons-react";
import type { Device } from "@/store/types/deviceStore.types";

interface DeviceSettingsHeroProps {
  device: Device;
  displayName: string;
  isOnline: boolean;
  isReconnecting: boolean;
  isLocked: boolean;
  onToggleLock: () => void;
}

export default function DeviceSettingsHero({
  device,
  displayName,
  isOnline,
  isReconnecting,
  isLocked,
  onToggleLock,
}: DeviceSettingsHeroProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-brand-border/50 bg-brand-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-brand-border/60 bg-brand-card text-brand-glow shadow-lg shadow-purple-950/30">
            <IconDeviceDesktop size={28} stroke={1.6} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight text-brand-glow">
                {displayName}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  isOnline
                    ? "border-status-online/30 bg-status-online/10 text-status-online"
                    : isReconnecting
                      ? "border-status-sudo/30 bg-status-sudo/10 text-status-sudo"
                      : "border-brand-glow/10 bg-brand-glow/5 text-brand-glow/65"
                }`}
              >
                {isOnline ? <IconWifi size={12} /> : <IconWifiOff size={12} />}
                {isOnline
                  ? "Online"
                  : isReconnecting
                    ? "Reconnecting"
                    : "Offline"}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  device.service
                    ? "border-status-online/30 bg-status-online/10 text-status-online"
                    : "border-status-sudo/30 bg-status-sudo/10 text-status-sudo"
                }`}
              >
                Service {device.service ? "Active" : "Inactive"}
              </span>
            </div>

            <p className="mt-1 text-xs text-brand-glow/65">
              {device.ipAddress ? `IP: ${device.ipAddress}` : "No active IP"}
              {" • "}
              {isLocked ? "PIN Locked" : "Unlocked & Ready"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleLock}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
            isLocked
              ? "border-status-offline/40 bg-status-offline/15 text-status-offline hover:bg-status-offline/25"
              : "border-status-online/40 bg-status-online/15 text-status-online hover:bg-status-online/25"
          }`}
        >
          {isLocked ? <IconLock size={16} /> : <IconLockOpen size={16} />}
          <span>{isLocked ? "Unlock Device" : "Lock Device"}</span>
        </button>
      </div>
    </div>
  );
}
