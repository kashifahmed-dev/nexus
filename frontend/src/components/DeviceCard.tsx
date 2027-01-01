import { useDeviceStore } from "@/store/device.store";
import { Device } from "@/store/types/deviceStore.types";
import { IconLock, IconLockOpen } from "@tabler/icons-react";
import { formatUnlockRemaining } from "@/utils/formatUnlockRemaining";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useNow } from "@/hooks/useNow";

function DeviceCard({ device }: { device: Device }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const setUnlockingDevice = useDeviceStore((s) => s.setUnlockingDevice);
  const now = useNow(Boolean(device.isUnlocked && device.unlockedUntil));
  const handleCopyId = () => {
    navigator.clipboard.writeText(device.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUnlock = () => {
    setUnlockingDevice(device);
  };

  const handleManage = () => {
    router.push("/devices/" + device.id);
  };

  const isOnline = device.online ?? false;
  const isReconnecting = !isOnline && device.status === "reconnecting";

  const subtitle = isOnline
    ? device.ipAddress || "Connected"
    : isReconnecting
      ? "Connection interrupted..."
      : device.lastSeen
        ? `Last seen ${new Date(device.lastSeen).toLocaleString([], {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}`
        : "Offline";

  return (
    <div className="group relative rounded-xl border border-brand-border bg-brand-surface p-5 transition-all duration-200 hover:border-brand-glow/40 hover:bg-brand-card">
      {/* Device Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-brand-border bg-brand-card text-brand">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-brand-glow">
              {device.deviceName || device.name || "Unknown Device"}
            </h3>

            <p className="truncate font-mono text-xs text-brand-glow/50">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Online Status */}
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
            isOnline
              ? "border-status-online/20 bg-status-online/10 text-status-online"
              : isReconnecting
                ? "border-status-sudo/20 bg-status-sudo/10 text-status-sudo"
                : "border-brand-border bg-brand-card text-brand-glow/50"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isOnline
                ? "animate-pulse bg-status-online"
                : isReconnecting
                  ? "animate-pulse bg-status-sudo"
                  : "bg-brand-glow/50"
            }`}
          />
          {isOnline ? "Online" : isReconnecting ? "Reconnecting" : "Offline"}
        </span>
      </div>

      {/* Divider */}
      <div className="my-4 border-t border-brand-border" />

      {/* Device Status */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        {/* Service Status */}
        <div className="flex items-center justify-between rounded-lg border border-brand-border bg-brand-base px-3 py-2.5">
          <span className="text-brand-glow/50">Service</span>

          <span
            className={`font-medium ${
              device.service ? "text-status-online" : "text-status-sudo"
            }`}
          >
            {device.service ? "Active" : "Inactive"}
          </span>
        </div>

        {/* Access Status */}
        <div className="flex items-center justify-between rounded-lg border border-brand-border bg-brand-base px-3 py-2.5">
          <span className="text-brand-glow/50">Access</span>

          {!device.hasPin ? (
            <span className="font-medium text-status-sudo">PIN Missing</span>
          ) : (
            <span
              className={`font-medium ${
                device.isUnlocked ? "text-status-online" : "text-status-offline"
              }`}
            >
              {device.isUnlocked
                ? (() => {
                    const rem = formatUnlockRemaining(
                      device.unlockedUntil,
                      now,
                    );
                    return rem ? `Unlocked · ${rem}` : "Unlocked";
                  })()
                : "Locked"}
            </span>
          )}
        </div>
      </div>

      {/* Device Actions */}
      <div className="mt-4 flex items-center justify-between gap-3 pt-1 text-xs">
        {/* Copy Device ID */}
        <button
          type="button"
          onClick={handleCopyId}
          title="Copy Device ID"
          className="flex min-w-0 items-center gap-1.5 font-mono text-brand-glow/50 transition-colors hover:text-brand-glow"
        >
          <span>ID: {device.id.slice(0, 8)}...</span>

          {copied ? (
            <span className="font-sans font-medium text-status-online">
              Copied!
            </span>
          ) : (
            <svg
              className="h-3.5 w-3.5 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          )}
        </button>

        {/* Action Buttons */}
        <div className="flex shrink-0 items-center gap-3">
          {device.hasPin && !device.isUnlocked && (
            <button
              type="button"
              onClick={handleUnlock}
              className={`flex items-center gap-1.5 font-medium text-brand-glow transition-colors hover:text-brand-hover hover:bg-brand-border p-2 rounded`}
            >
              {!device.isUnlocked ? (
                <IconLockOpen size={15} stroke={1.8} />
              ) : (
                <IconLock size={15} stroke={1.8} />
              )}
              {!device.isUnlocked ? "Unlock Device" : "Lock Device"}
            </button>
          )}

          <button
            type="button"
            onClick={handleManage}
            className="font-medium text-brand-glow/65 transition-colors hover:text-brand-glow"
          >
            {!device.hasPin ? "Finish Setup →" : "Manage →"}
          </button>
        </div>
      </div>
    </div>
  );
}
export default DeviceCard;
