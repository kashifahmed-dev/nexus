"use client";

import {
  IconBolt,
  IconDeviceDesktop,
  IconLock,
  IconLockOpen,
  IconPlus,
  IconSettings,
} from "@tabler/icons-react";
import type { Device } from "@/store/types/deviceStore.types";
import { formatUnlockRemaining } from "@/utils/formatUnlockRemaining";
import { useNow } from "@/hooks/useNow";

interface Props {
  devices: Device[];
  loading: boolean;
  selectedDeviceId?: string | null;
  onSelect: (d: Device) => void;
  onLockToggle?: (d: Device) => void;
  onSettings?: (d: Device) => void;
  onAdd: () => void;
}

function formatShortLastSeen(lastSeen?: string): string {
  if (!lastSeen) return "Offline";
  const date = new Date(lastSeen);
  if (Number.isNaN(date.getTime())) return lastSeen;
  const isToday = new Date().toDateString() === date.toDateString();
  return isToday
    ? date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : date.toLocaleDateString([], { month: "short", day: "numeric" });
}

function DeviceRow({
  d,
  selected,
  onSelect,
  onLock,
  onSettings,
}: {
  d: Device;
  selected: boolean;
  onSelect: () => void;
  onLock: () => void;
  onSettings: () => void;
}) {
  const name = d.deviceName || d.name || "Nexus Device";
  const now = useNow(Boolean(d.isUnlocked && d.unlockedUntil));
  const isUnlockedLive =
    Boolean(d.isUnlocked) && (!d.unlockedUntil || d.unlockedUntil > now);
  const locked = Boolean(d.hasPin && !isUnlockedLive);
  const isReconnecting = !d.online && d.status === "reconnecting";

  return (
    <div
      className={`group flex items-center gap-1.5 rounded-lg border px-2 py-2 transition-colors ${
        selected
          ? "border-brand-glow/[0.1] bg-brand-glow/[0.07]"
          : "border-transparent hover:bg-brand-glow/[0.045]"
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
      >
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
            d.online
              ? "border-status-online/25 bg-status-online/10 text-status-online"
              : isReconnecting
                ? "border-status-sudo/25 bg-status-sudo/10 text-status-sudo"
                : "border-brand-glow/10 text-brand-glow/45"
          }`}
        >
          <IconDeviceDesktop size={14} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12px] font-medium text-brand-glow/90">
            {name}
          </span>
          <span
            className={`mt-0.5 block truncate text-[10px] ${
              d.online
                ? "text-status-online"
                : isReconnecting
                  ? "text-status-sudo"
                  : "text-brand-glow/45"
            }`}
          >
            {d.online
              ? "Online"
              : isReconnecting
                ? "Reconnecting..."
                : formatShortLastSeen(d.lastSeen)}
          </span>
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-1">
        <span
          title={
            d.service ? "Companion service active" : "Companion service paused"
          }
          className={`flex h-6 w-5 items-center justify-center ${
            d.service ? "text-brand-glow/70" : "text-brand-glow/30"
          }`}
        >
          <IconBolt size={13} />
        </span>
        <button
          type="button"
          onClick={onLock}
          title={
            locked
              ? "Unlock device"
              : d.hasPin
                ? (() => {
                    const rem = formatUnlockRemaining(d.unlockedUntil, now);
                    return rem ? `Device unlocked · ${rem}` : "Device unlocked";
                  })()
                : "No device PIN"
          }
          aria-label={`Lock status for ${name}`}
          className={`flex h-6 w-6 items-center justify-center rounded-md border transition-colors cursor-pointer ${
            !d.hasPin
              ? "border-transparent text-brand-glow/40 hover:bg-brand-glow/5"
              : locked
                ? "border-status-offline/25 bg-status-offline/10 text-status-offline hover:bg-status-offline/20"
                : "border-status-online/25 bg-status-online/10 text-status-online hover:bg-status-online/20"
          }`}
        >
          {locked ? <IconLock size={13} /> : <IconLockOpen size={13} />}
        </button>
        <button
          type="button"
          onClick={onSettings}
          title="Device settings"
          aria-label={`Settings for ${name}`}
          className="flex h-6 w-6 items-center justify-center rounded-md text-brand-glow/45 transition-colors hover:bg-brand-glow/10 hover:text-brand-glow cursor-pointer"
        >
          <IconSettings size={13} />
        </button>
      </div>
    </div>
  );
}

export default function SidebarDevices(p: Props) {
  return (
    <section
      id="sidebar-device-list"
      className="mt-1.5 rounded-xl border border-brand-glow/[0.08] bg-brand-base/25 p-2"
    >
      <div className="mb-1.5 flex items-center justify-between px-1 pb-1.5 border-b border-brand-glow/[0.06]">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-glow/50">
            Paired devices
          </p>
          <p className="mt-0.5 text-[10px] text-brand-glow/40">
            {p.devices.filter((d) => d.online).length} online ·{" "}
            {p.devices.length} total
          </p>
        </div>
        <button
          type="button"
          onClick={p.onAdd}
          title="Pair new device"
          aria-label="Add device"
          className="sidebar-icon-button"
        >
          <IconPlus size={15} />
        </button>
      </div>
      <div className="flex max-h-52 flex-col gap-0.5 overflow-y-auto">
        {p.devices.map((d) => (
          <DeviceRow
            key={d.id}
            d={d}
            selected={p.selectedDeviceId === d.id}
            onSelect={() => p.onSelect(d)}
            onLock={() => p.onLockToggle?.(d)}
            onSettings={() => p.onSettings?.(d)}
          />
        ))}
        {p.loading && !p.devices.length && (
          <p className="py-4 text-center text-xs text-brand-glow/50">
            Loading devices...
          </p>
        )}
        {!p.loading && !p.devices.length && (
          <div className="py-4 text-center">
            <IconDeviceDesktop
              className="mx-auto mb-1.5 text-brand-glow/35"
              size={18}
            />
            <p className="text-xs text-brand-glow/65">No devices paired</p>
            <p className="mt-0.5 text-[10px] text-brand-glow/40">
              Use + to connect a PC
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
