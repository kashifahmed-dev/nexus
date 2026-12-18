import {
  IconBolt,
  IconDeviceDesktop,
  IconLock,
  IconLockOpen,
  IconPlus,
  IconSettings,
} from "@tabler/icons-react";
import type { Device } from "@/store/types/deviceStore.types";
interface Props {
  devices: Device[];
  loading: boolean;
  selectedDeviceId?: string | null;
  onSelect: (d: Device) => void;
  onLockToggle?: (d: Device) => void;
  onSettings?: (d: Device) => void;
  onAdd: () => void;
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
  const locked = Boolean(d.hasPin && !d.isUnlocked);

  return (
    <div
      className={`group flex items-center gap-1 rounded-lg px-2 py-2 ${selected ? "bg-white/[0.09]" : "hover:bg-white/[0.05]"}`}
    >
      <button
        onClick={onSelect}
        aria-pressed={selected}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
      >
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${d.online ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400" : "border-white/10 text-zinc-500"}`}
        >
          <IconDeviceDesktop size={16} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-medium text-zinc-200">
            {name}
          </span>
          <span
            className={`mt-0.5 block truncate text-[10px] ${d.online ? "text-emerald-400" : "text-zinc-500"}`}
          >
            {d.online
              ? "Online"
              : d.lastSeen
                ? new Date(d.lastSeen).toLocaleString()
                : "Offline"}
          </span>
        </span>
      </button>
      <span
        title={
          d.service ? "Companion service active" : "Companion service paused"
        }
        className={d.service ? "text-zinc-300" : "text-zinc-600"}
      >
        <IconBolt size={14} />
      </span>
      <button
        onClick={onLock}
        title={
          locked
            ? "Unlock device"
            : d.hasPin
              ? "Device unlocked"
              : "No device PIN"
        }
        aria-label={`Lock status for ${name}`}
        className={`flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${!d.hasPin ? "border-transparent text-zinc-500 hover:bg-white/5" : locked ? "border-red-500/20 bg-red-500/10 text-red-300 hover:bg-red-500/15" : "border-emerald-500/20 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15"}`}
      >
        {locked ? <IconLock size={14} /> : <IconLockOpen size={14} />}
      </button>
      <button
        onClick={onSettings}
        title="Device settings"
        aria-label={`Settings for ${name}`}
        className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-white/10 hover:text-white"
      >
        <IconSettings size={14} />
      </button>
    </div>
  );
}
export default function SidebarDevices(p: Props) {
  return (
    <section
      id="sidebar-device-list"
      className="mx-1 mt-1 rounded-xl border border-white/[0.08] bg-black/20 p-2"
    >
      <div className="mb-1 flex items-center justify-between px-1 pb-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Paired devices
          </p>
          <p className="mt-0.5 text-[10px] text-zinc-600">
            {p.devices.filter((d) => d.online).length} connected Ã‚Â·{" "}
            {p.devices.length} total
          </p>
        </div>
        <button
          onClick={p.onAdd}
          title="Pair new device"
          aria-label="Add device"
          className="sidebar-icon-button"
        >
          <IconPlus size={16} />
        </button>
      </div>
      <div className="flex max-h-56 flex-col gap-0.5 overflow-y-auto">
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
          <p className="py-4 text-center text-xs text-zinc-500">
            Loading devicesÃ¢â‚¬Â¦
          </p>
        )}
        {!p.loading && !p.devices.length && (
          <div className="py-5 text-center">
            <IconDeviceDesktop
              className="mx-auto mb-2 text-zinc-600"
              size={20}
            />
            <p className="text-xs text-zinc-400">No devices paired</p>
            <p className="mt-1 text-[10px] text-zinc-600">
              Use + to connect a PC
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
