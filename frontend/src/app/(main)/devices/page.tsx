"use client";

import DeviceCard from "@/components/DeviceCard";
import FadeIn from "@/components/ui/FadeIn";
import { useDeviceStore } from "@/store/device.store";

export default function DevicesPage() {
  const devices = useDeviceStore((state) => state.devices);
  const isDeviceLoading = useDeviceStore((state) => state.isDeviceLoading);

  return (
    <div className="min-h-screen bg-brand-base px-4 py-8 text-brand-glow sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Page Header */}
        <FadeIn y={8}>
          <div className="mb-8 flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-brand-glow">
                Connected Devices
              </h1>

              <p className="mt-1 text-sm text-brand-glow/50">
                Manage and monitor active workstations on your network.
              </p>
            </div>

            <span className="shrink-0 rounded-md border border-brand-border bg-brand-surface px-3 py-1.5 text-sm font-medium text-brand-glow/75">
              {devices.length} {devices.length === 1 ? "Device" : "Devices"}
            </span>
          </div>
        </FadeIn>

        {/* Device Grid */}
        {isDeviceLoading && devices.length === 0 ? (
          <FadeIn delay={0.05} y={8}>
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-brand-border bg-brand-surface p-12 text-center">
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-brand/40 border-t-brand-glow" />
              <p className="text-sm font-medium text-brand-glow/75">
                Loading devices...
              </p>
            </div>
          </FadeIn>
        ) : devices.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {devices.map((device, index) => (
              <FadeIn key={device.id} delay={Math.min(index * 0.04, 0.24)} y={10}>
                <DeviceCard device={device} />
              </FadeIn>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-12 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-brand-border bg-brand-card text-brand-glow/50">
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.6}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </div>

            <p className="text-sm font-medium text-brand-glow">No devices found</p>

            <p className="mt-1 text-xs text-brand-glow/50">
              Waiting for incoming WebSocket device list...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
