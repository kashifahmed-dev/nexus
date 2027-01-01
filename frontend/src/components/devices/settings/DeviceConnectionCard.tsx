"use client";

import { IconCheck, IconCopy } from "@tabler/icons-react";
import type { Device } from "@/store/types/deviceStore.types";
import { formatUnlockRemaining } from "@/utils/formatUnlockRemaining";
import { useNow } from "@/hooks/useNow";

interface DeviceConnectionCardProps {
  device: Device;
  isOnline: boolean;
  copied: boolean;
  onCopyId: () => void;
}

export default function DeviceConnectionCard({
  device,
  isOnline,
  copied,
  onCopyId,
}: DeviceConnectionCardProps) {
  const now = useNow(Boolean(device.isUnlocked && device.unlockedUntil));
  const isUnlockedLive =
    Boolean(device.isUnlocked) &&
    (!device.unlockedUntil || device.unlockedUntil > now);

  return (
    <section className="rounded-2xl border border-brand-border/50 bg-brand-surface p-5">
      <h2 className="mb-4 text-sm font-semibold text-brand-glow">
        Connection & Hardware Details
      </h2>

      <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-brand-border/40 bg-brand-card p-3.5">
          <span className="text-brand-glow/65">Device ID</span>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <code className="truncate font-mono text-brand-glow/90">
              {device.id}
            </code>
            <button
              type="button"
              onClick={onCopyId}
              className="shrink-0 text-brand-glow/65 transition hover:text-brand-glow cursor-pointer"
              title="Copy Device ID"
            >
              {copied ? (
                <IconCheck size={14} className="text-status-online" />
              ) : (
                <IconCopy size={14} />
              )}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-brand-border/40 bg-brand-card p-3.5">
          <span className="text-brand-glow/65">IP Address</span>
          <p className="mt-1.5 font-mono text-brand-glow/90">
            {device.ipAddress || "Unavailable"}
          </p>
        </div>

        <div className="rounded-xl border border-brand-border/40 bg-brand-card p-3.5">
          <span className="text-brand-glow/65">Sudo Session</span>
          <p className="mt-1.5 text-brand-glow/90 tabular-nums">
            {isUnlockedLive
              ? (() => {
                  const rem = formatUnlockRemaining(device.unlockedUntil, now);
                  return rem ? `Active · ${rem}` : "Active";
                })()
              : "Locked"}
          </p>
        </div>

        <div className="rounded-xl border border-brand-border/40 bg-brand-card p-3.5">
          <span className="text-brand-glow/65">Last Seen</span>
          <p className="mt-1.5 truncate text-brand-glow/90">
            {isOnline
              ? "Active now"
              : device.lastSeen
                ? new Date(device.lastSeen).toLocaleString()
                : "Offline"}
          </p>
        </div>
      </div>
    </section>
  );
}
