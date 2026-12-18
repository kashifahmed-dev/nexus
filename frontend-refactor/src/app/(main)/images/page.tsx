"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { IconEye, IconLock, IconPhoto, IconRefresh } from "@tabler/icons-react";
import { apiRequest } from "@/lib/api";
import { useDeviceStore } from "@/store/device.store";
import { useAuthStore } from "@/store/userData.store";

interface DeviceImageItem {
  imageId: string;
  deviceId: string;
  deviceName?: string;
  size?: number | null;
  createdAt: string;
  base64?: string | null;
  isDeleted?: boolean;
  error?: string | null;
}

export default function ImagesPage() {
  const { token, _hasHydrated } = useAuthStore();
  const devices = useDeviceStore((s) => s.devices);
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId);
  const setUnlockingDevice = useDeviceStore((s) => s.setUnlockingDevice);

  const [items, setItems] = useState<DeviceImageItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const activeDevice =
    devices.find((d) => d.id === selectedDeviceId) ?? devices[0] ?? null;

  const hydrateBatchFromDevice = useCallback(
    async (batch: DeviceImageItem[]) => {
      if (!activeDevice || !activeDevice.online) return batch;
      if (activeDevice.hasPin && !activeDevice.isUnlocked) return batch;

      const ids = batch
        .filter((b) => b.deviceId === activeDevice.id && !b.base64 && !b.isDeleted)
        .map((b) => b.imageId);

      if (ids.length === 0) return batch;

      const res = await apiRequest<{
        images: Array<{
          imageId: string;
          base64: string | null;
          isDeleted: boolean;
        }>;
      }>("/devices/get-images", {
        method: "POST",
        body: {
          deviceId: activeDevice.id,
          imageIds: ids,
        },
      });

      if (!res.success || !res.data?.images) {
        return batch.map((item) => ({
          ...item,
          error: res.msg || "Could not load image",
        }));
      }

      const map = new Map(res.data.images.map((img) => [img.imageId, img]));
      return batch.map((item) => {
        const match = map.get(item.imageId);
        if (!match) return item;
        return {
          ...item,
          base64: match.base64,
          isDeleted: match.isDeleted,
        };
      });
    },
    [activeDevice],
  );

  const loadImages = useCallback(
    async (cursor?: string | null) => {
      if (!token || !_hasHydrated) return;

      const isLoadMore = Boolean(cursor);
      if (isLoadMore) setLoadingMore(true);
      else setLoading(true);

      const query = new URLSearchParams({ limit: "10" });
      if (activeDevice?.id) query.set("deviceId", activeDevice.id);
      if (cursor) query.set("cursor", cursor);

      const res = await apiRequest<{
        items: DeviceImageItem[];
        hasMore: boolean;
        nextCursor: string | null;
      }>(`/devices/images?${query.toString()}`, { method: "GET" });

      if (res.success && res.data) {
        const hydrated = await hydrateBatchFromDevice(res.data.items);
        setItems((prev) => (isLoadMore ? [...prev, ...hydrated] : hydrated));
        setHasMore(res.data.hasMore);
        setNextCursor(res.data.nextCursor);
      }

      setLoading(false);
      setLoadingMore(false);
    },
    [token, _hasHydrated, activeDevice?.id, hydrateBatchFromDevice],
  );

  useEffect(() => {
    loadImages(null);
  }, [token, _hasHydrated, activeDevice?.id, activeDevice?.isUnlocked]);

  const isLocked = Boolean(activeDevice?.hasPin && !activeDevice?.isUnlocked);

  return (
    <div className="flex-1 overflow-y-auto bg-brand-base px-4 py-6 text-brand-glow sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 pb-10">
        {/* Header */}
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

          <div className="flex items-center gap-2">
            {activeDevice && isLocked && (
              <button
                type="button"
                onClick={() => setUnlockingDevice(activeDevice)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-status-offline/40 bg-status-offline/15 px-3.5 py-2 text-xs font-medium text-status-offline transition hover:bg-status-offline/25 cursor-pointer"
              >
                <IconLock size={14} />
                <span>Unlock Device to View</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => loadImages(null)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border/60 bg-brand-surface px-3.5 py-2 text-xs font-medium text-brand-glow/90 transition hover:border-brand hover:text-brand-glow cursor-pointer"
            >
              <IconRefresh size={14} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Grid */}
        {loading && items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-brand-border/50 bg-brand-surface p-12 text-center">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-brand/40 border-t-brand-glow" />
            <p className="text-xs text-brand-glow/75">Loading screenshots...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-brand-border/50 bg-brand-surface p-12 text-center">
            <IconPhoto size={28} className="text-brand-glow/50" />
            <p className="text-sm font-medium text-brand-glow">No screenshots yet</p>
            <p className="text-xs text-brand-glow/65">
              Screenshots captured on this device will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <div
                key={item.imageId}
                className="flex flex-col overflow-hidden rounded-xl border border-brand-border/50 bg-brand-surface"
              >
                <div className="relative flex h-48 items-center justify-center bg-brand-base/30">
                  {item.base64 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewSrc(`data:image/png;base64,${item.base64}`)
                      }
                      className="h-full w-full cursor-pointer"
                    >
                      <Image
                        src={`data:image/png;base64,${item.base64}`}
                        alt={item.imageId}
                        width={640}
                        height={360}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ) : item.isDeleted ? (
                    <span className="text-xs text-status-offline">
                      Image was deleted from device
                    </span>
                  ) : isLocked ? (
                    <button
                      type="button"
                      onClick={() =>
                        activeDevice && setUnlockingDevice(activeDevice)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-brand-border/60 bg-brand-card px-3 py-1.5 text-xs text-brand-glow hover:text-brand-glow cursor-pointer"
                    >
                      <IconLock size={14} />
                      <span>Locked</span>
                    </button>
                  ) : !activeDevice?.online ? (
                    <span className="text-xs text-brand-glow/50">
                      Device offline
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs text-brand-glow/65">
                      <IconEye size={14} />
                      <span>{item.error || "Waiting for device..."}</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-brand-border/30 px-3 py-2.5 text-[11px]">
                  <span className="truncate font-mono text-brand-glow/75">
                    {item.imageId}
                  </span>
                  <span className="shrink-0 text-brand-glow/50">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Load More Button */}
        {hasMore && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => loadImages(nextCursor)}
              disabled={loadingMore}
              className="rounded-xl border border-brand-border/60 bg-brand-surface px-5 py-2.5 text-xs font-medium text-brand-glow transition hover:border-brand hover:bg-brand-overlay/60 hover:text-brand-glow disabled:opacity-50 cursor-pointer"
            >
              {loadingMore ? "Loading..." : "Load More"}
            </button>
          </div>
        )}
      </div>

      {/* Fullscreen Preview */}
      {previewSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-base/85 p-4 backdrop-blur-sm"
          onClick={() => setPreviewSrc(null)}
        >
          <Image
            src={previewSrc}
            alt="Screenshot preview"
            width={1600}
            height={1200}
            unoptimized
            className="h-auto max-h-[90vh] w-auto max-w-[95vw] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
