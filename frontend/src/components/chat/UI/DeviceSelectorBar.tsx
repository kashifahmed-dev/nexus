"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  Lock,
  Monitor,
  Plus,
  Unlock,
} from "lucide-react";
import { useDeviceStore } from "@/store/device.store";
import type { Device } from "@/store/types/deviceStore.types";

function getDeviceMeta(device: Device | null) {
  if (!device) {
    return {
      label: "No device paired",
      dotClass: "bg-brand-glow/30",
      statusText: "Pair a device",
      isLocked: false,
      isReady: false,
    };
  }
  const isLocked = Boolean(device.hasPin && !device.isUnlocked);
  if (!device.online) {
    return {
      label: device.deviceName || device.name || "Nexus Device",
      dotClass: "bg-brand-glow/30",
      statusText: "Offline",
      isLocked,
      isReady: false,
    };
  }
  if (!device.service) {
    return {
      label: device.deviceName || device.name || "Nexus Device",
      dotClass: "bg-status-sudo",
      statusText: "Service paused",
      isLocked,
      isReady: false,
    };
  }
  if (isLocked) {
    return {
      label: device.deviceName || device.name || "Nexus Device",
      dotClass: "bg-status-offline",
      statusText: "Locked",
      isLocked: true,
      isReady: false,
    };
  }
  return {
    label: device.deviceName || device.name || "Nexus Device",
    dotClass:
      "bg-status-online shadow-[0_0_8px_color-mix(in_srgb,var(--color-status-online)_55%,transparent)]",
    statusText: "Ready",
    isLocked: false,
    isReady: true,
  };
}

export default function DeviceSelectorBar() {
  const devices = useDeviceStore((s) => s.devices);
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId);
  const setSelectedDevice = useDeviceStore((s) => s.setSelectedDevice);
  const setUnlockingDevice = useDeviceStore((s) => s.setUnlockingDevice);

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeDeviceId = selectedDeviceId ?? devices[0]?.id ?? null;
  const activeDevice = devices.find((d) => d.id === activeDeviceId) ?? null;
  const activeMeta = getDeviceMeta(activeDevice);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  if (devices.length === 0) {
    return (
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <Link
          href="/auth/device-setup"
          className="inline-flex items-center gap-2 rounded-full border border-dashed border-brand-border/70 bg-brand-surface/70 px-3 py-1 text-[11px] font-medium text-brand-glow/70 transition hover:border-brand/60 hover:text-brand-glow"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Pair a device to start</span>
        </Link>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative mb-2 flex items-center justify-between gap-2 px-0.5"
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={open}
          className="inline-flex max-w-[260px] items-center gap-2 rounded-full border border-brand-border/60 bg-brand-surface/85 px-2.5 py-1 text-[11px] font-medium text-brand-glow/85 backdrop-blur-sm transition hover:border-brand/50 hover:bg-brand-card hover:text-brand-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 cursor-pointer"
        >
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${activeMeta.dotClass}`} />
          <Monitor className="h-3.5 w-3.5 shrink-0 text-brand-glow/60" />
          <span className="truncate">{activeMeta.label}</span>
          <span className="hidden shrink-0 text-[10px] text-brand-glow/45 sm:inline">
            • {activeMeta.statusText}
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-brand-glow/50 transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {activeDevice?.online && activeDevice.service && activeMeta.isLocked && (
          <button
            type="button"
            onClick={() => setUnlockingDevice(activeDevice)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-status-offline/35 bg-status-offline/10 px-2.5 py-1 text-[10px] font-medium text-status-offline transition hover:bg-status-offline/20 cursor-pointer"
          >
            <Lock className="h-3 w-3" />
            <span>Unlock</span>
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            role="listbox"
            aria-label="Select target device"
            className="absolute bottom-full left-0 z-40 mb-2 w-72 overflow-hidden rounded-xl border border-brand-border/60 bg-brand-card/95 p-1.5 shadow-2xl backdrop-blur-md"
          >
            <div className="px-2.5 py-1.5 text-[10px] font-semibold tracking-wider text-brand-glow/45 uppercase">
              Target Device
            </div>

            <div className="flex max-h-60 flex-col gap-0.5 overflow-y-auto">
              {devices.map((device) => {
                const meta = getDeviceMeta(device);
                const isSelected = device.id === activeDeviceId;

                return (
                  <div
                    key={device.id}
                    className={`flex items-center gap-2 rounded-lg px-2.5 py-2 transition ${
                      isSelected
                        ? "bg-brand-overlay/80 text-brand-glow"
                        : "text-brand-glow/75 hover:bg-brand-overlay/45 hover:text-brand-glow"
                    }`}
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        setSelectedDevice(device.id);
                        setOpen(false);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium">
                          {meta.label}
                        </div>
                        <div className="text-[10px] text-brand-glow/50">
                          {meta.statusText}
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-status-online" />
                      )}
                    </button>

                    {device.online && device.service && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          setUnlockingDevice(device);
                        }}
                        title={meta.isLocked ? "Unlock device" : "Lock device"}
                        aria-label={
                          meta.isLocked
                            ? `Unlock ${meta.label}`
                            : `Lock ${meta.label}`
                        }
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition cursor-pointer ${
                          meta.isLocked
                            ? "border-status-offline/35 bg-status-offline/10 text-status-offline hover:bg-status-offline/20"
                            : "border-brand-border/50 bg-brand-surface/70 text-brand-glow/60 hover:border-brand/50 hover:text-brand-glow"
                        }`}
                      >
                        {meta.isLocked ? (
                          <Lock className="h-3 w-3" />
                        ) : (
                          <Unlock className="h-3 w-3" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-1 border-t border-brand-border/40 pt-1">
              <Link
                href="/auth/device-setup"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-brand-glow/65 transition hover:bg-brand-overlay/50 hover:text-brand-glow"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Pair another device</span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
