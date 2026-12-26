"use client";

import { useCallback, useEffect, useState } from "react";
import { IconPhoto } from "@tabler/icons-react";
import { apiRequest } from "@/lib/api";
import { useDeviceStore } from "@/store/device.store";
import { useAuthStore } from "@/store/userData.store";
import ImagesHeader from "@/components/images/ImagesHeader";
import ImagesSelectionBar from "@/components/images/ImagesSelectionBar";
import ImageCard from "@/components/images/ImageCard";
import ImagesDeleteModal from "@/components/images/ImagesDeleteModal";
import ImagePreviewModal from "@/components/images/ImagePreviewModal";
import {
  DELETE_BATCH_LIMIT,
  type DeviceImageItem,
  type ImageFeedback,
} from "@/components/images/types";

export default function ImagesPage() {
  const { token, _hasHydrated } = useAuthStore();
  const devices = useDeviceStore((s) => s.devices);
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId);
  const setUnlockingDevice = useDeviceStore((s) => s.setUnlockingDevice);

  const [viewedDeviceId, setViewedDeviceId] = useState<string | null>(null);
  const [items, setItems] = useState<DeviceImageItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmIds, setConfirmIds] = useState<string[] | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<ImageFeedback | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const effectiveDeviceId =
    viewedDeviceId ?? selectedDeviceId ?? devices[0]?.id ?? null;
  const activeDevice =
    devices.find((d) => d.id === effectiveDeviceId) ?? devices[0] ?? null;

  const isLocked = Boolean(activeDevice?.hasPin && !activeDevice?.isUnlocked);
  const canDelete = Boolean(activeDevice?.online && !isLocked && !deleting);

  const hydrateBatchFromDevice = useCallback(
    async (batch: DeviceImageItem[]) => {
      if (!activeDevice || !activeDevice.online) return batch;
      if (activeDevice.hasPin && !activeDevice.isUnlocked) return batch;

      const ids = batch
        .filter(
          (b) => b.deviceId === activeDevice.id && !b.base64 && !b.isDeleted,
        )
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
      else {
        setLoading(true);
        setSelectedIds(new Set());
      }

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
    [token, _hasHydrated, activeDevice, hydrateBatchFromDevice],
  );

  useEffect(() => {
    if (!token || !_hasHydrated) return;
    let cancelled = false;

    const timer = window.setTimeout(() => {
      if (!cancelled) void loadImages(null);
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, _hasHydrated, activeDevice?.id, activeDevice?.isUnlocked]);

  const toggleSelect = (imageId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(imageId)) next.delete(imageId);
      else next.add(imageId);
      return next;
    });
  };

  const allSelected = items.length > 0 && selectedIds.size === items.length;

  const toggleSelectAll = () => {
    if (allSelected) setSelectedIds(new Set());
    else setSelectedIds(new Set(items.map((i) => i.imageId)));
  };

  const handleConfirmDelete = async () => {
    if (!confirmIds || confirmIds.length === 0 || !activeDevice) return;

    setDeleting(true);
    setFeedback(null);

    const deletedSet = new Set<string>();
    let lastError: string | null = null;

    for (let i = 0; i < confirmIds.length; i += DELETE_BATCH_LIMIT) {
      const batch = confirmIds.slice(i, i + DELETE_BATCH_LIMIT);
      const res = await apiRequest<{
        deletedIds: string[];
        count: number;
      }>("/devices/images", {
        method: "DELETE",
        body: {
          deviceId: activeDevice.id,
          imageIds: batch,
        },
      });

      if (!res.success) {
        lastError = res.msg || "Failed to delete images.";
        break;
      }

      for (const id of res.data?.deletedIds ?? batch) {
        deletedSet.add(id);
      }
    }

    if (deletedSet.size > 0) {
      setItems((prev) => prev.filter((item) => !deletedSet.has(item.imageId)));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of deletedSet) next.delete(id);
        return next;
      });
    }

    if (lastError) {
      setFeedback({ type: "error", msg: lastError });
    } else if (deletedSet.size > 0) {
      setFeedback({
        type: "success",
        msg: `Deleted ${deletedSet.size} screenshot${deletedSet.size === 1 ? "" : "s"}.`,
      });
    }

    setConfirmIds(null);
    setDeleting(false);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-brand-base px-4 py-6 text-brand-glow sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 pb-10">
        <ImagesHeader
          devices={devices}
          activeDevice={activeDevice}
          isLocked={isLocked}
          loading={loading}
          onSelectDevice={(deviceId) => {
            setViewedDeviceId(deviceId);
            setSelectedIds(new Set());
            setFeedback(null);
          }}
          onUnlockDevice={setUnlockingDevice}
          onRefresh={() => {
            setFeedback(null);
            void loadImages(null);
          }}
        />

        {feedback && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs ${
              feedback.type === "error"
                ? "border-status-offline/40 bg-status-offline/10 text-status-offline"
                : "border-status-online/40 bg-status-online/10 text-status-online"
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {items.length > 0 && (
          <ImagesSelectionBar
            allSelected={allSelected}
            selectedCount={selectedIds.size}
            deviceOnline={Boolean(activeDevice?.online)}
            canDelete={canDelete}
            onToggleSelectAll={toggleSelectAll}
            onDeleteSelected={() => setConfirmIds(Array.from(selectedIds))}
          />
        )}

        {loading && items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-brand-border/50 bg-brand-surface p-12 text-center">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-brand/40 border-t-brand-glow" />
            <p className="text-xs text-brand-glow/75">Loading screenshots...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-brand-border/50 bg-brand-surface p-12 text-center">
            <IconPhoto size={28} className="text-brand-glow/50" />
            <p className="text-sm font-medium text-brand-glow">
              No screenshots yet
            </p>
            <p className="text-xs text-brand-glow/65">
              Screenshots captured on this device will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ImageCard
                key={item.imageId}
                item={item}
                isSelected={selectedIds.has(item.imageId)}
                isLocked={isLocked}
                deviceOnline={Boolean(activeDevice?.online)}
                canDelete={canDelete}
                onToggleSelect={toggleSelect}
                onPreview={setPreviewSrc}
                onUnlock={() => activeDevice && setUnlockingDevice(activeDevice)}
                onDelete={(imageId) => setConfirmIds([imageId])}
              />
            ))}
          </div>
        )}

        {hasMore && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => void loadImages(nextCursor)}
              disabled={loadingMore}
              className="rounded-xl border border-brand-border/60 bg-brand-surface px-5 py-2.5 text-xs font-medium text-brand-glow transition hover:border-brand hover:bg-brand-overlay/60 hover:text-brand-glow disabled:opacity-50 cursor-pointer"
            >
              {loadingMore ? "Loading..." : "Load More"}
            </button>
          </div>
        )}
      </div>

      {confirmIds && (
        <ImagesDeleteModal
          count={confirmIds.length}
          deviceName={activeDevice?.deviceName}
          deleting={deleting}
          onCancel={() => setConfirmIds(null)}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}

      {previewSrc && (
        <ImagePreviewModal
          src={previewSrc}
          onClose={() => setPreviewSrc(null)}
        />
      )}
    </div>
  );
}
