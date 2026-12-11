"use client";

import { useDeviceStore } from "@/store/device.store";
import { Device } from "@/store/types/deviceStore.types";
import { useState } from "react";

interface DeviceCardProps {
  device: Device;
  onSelectDevice?: (device: Device) => void;
}

export function DeviceCard({ device, onSelectDevice }: DeviceCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyId = () => {
    navigator.clipboard.writeText(device.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isOnline = device.online ?? false;

  const subtitle = isOnline
    ? device.ipAddress || "Connected"
    : device.lastSeen
      ? `Last seen ${new Date(device.lastSeen).toLocaleString([], {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}`
      : "Offline";

  return (
    <div className="group relative rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      {/* Header: Icon, Name, and Online Status */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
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

          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {device.deviceName || device.name || "Unknown Device"}
            </h3>
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Online Status Pill */}
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
            isOnline
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isOnline ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
            }`}
          />
          {isOnline ? "Online" : "Offline"}
        </span>
      </div>

      {/* Divider */}
      <div className="my-4 border-t border-slate-100 dark:border-slate-800" />

      {/* Status Indicators: Service & Access / PIN Setup */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
          <span className="text-slate-500 dark:text-slate-400">Service</span>
          <span
            className={`font-medium ${
              device.service
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-amber-600"
            }`}
          >
            {device.service ? "Active" : "Inactive"}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
          <span className="text-slate-500 dark:text-slate-400">Access</span>
          {!device.hasPin ? (
            <span className="font-medium text-amber-600 dark:text-amber-400">
              PIN Missing
            </span>
          ) : (
            <span
              className={`font-medium ${
                device.isUnlocked
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {device.isUnlocked ? "Unlocked" : "Locked"}
            </span>
          )}
        </div>
      </div>

      {/* Footer: Truncated UUID with Copy & Manage Trigger */}
      <div className="mt-4 flex items-center justify-between pt-1 text-xs text-slate-400">
        <button
          type="button"
          onClick={handleCopyId}
          title="Copy Device ID"
          className="flex items-center gap-1.5 font-mono transition-colors hover:text-slate-700 dark:hover:text-slate-200"
        >
          <span>ID: {device.id.slice(0, 8)}...</span>
          {!copied ? (
            <svg
              className="h-3.5 w-3.5"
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
          ) : (
            <span className="font-sans font-medium text-emerald-500">
              Copied!
            </span>
          )}
        </button>

        {onSelectDevice && (
          <button
            type="button"
            onClick={() => onSelectDevice(device)}
            className="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            {!device.hasPin ? "Finish Setup →" : "Manage →"}
          </button>
        )}
      </div>
    </div>
  );
}

export function DevicesPage() {
  const devices = useDeviceStore((state) => state.devices);

  const handleManageDevice = (device: Device) => {
    console.log("Selected device:", device);
    // e.g., if (!device.hasPin) router.push("/device-setup?step=pin");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Connected Devices
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage and monitor active workstations on your network.
          </p>
        </div>

        <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {devices.length} {devices.length === 1 ? "Device" : "Devices"}
        </span>
      </div>

      {/* Responsive Card Grid */}
      {devices.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {devices.map((device) => (
            <DeviceCard
              key={device.id}
              device={device}
              onSelectDevice={handleManageDevice}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-700">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            No devices found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Waiting for incoming WebSocket device list...
          </p>
        </div>
      )}
    </div>
  );
}

export default DevicesPage;
