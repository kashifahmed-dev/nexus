"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  IconAlertTriangle,
  IconCheck,
  IconEye,
  IconLock,
  IconPhoto,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react";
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

const DELETE_BATCH_LIMIT = 50;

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
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const effectiveDeviceId = viewedDeviceId ?? selectedDeviceId ?? devices[0]?.id ?? null;
  const activeDevice =
    devices.find((d) => d.id === effectiveDeviceId) ?? devices[0] ?? null;

  const isLocked = Boolean(activeDevice?.hasPin && !activeDevice?.isUnlocked);
  const canDelete = Boolean(activeDevice?.online && !isLocked && !deleting);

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

          <div className="flex flex-wrap items-center gap-2">
            {devices.length > 0 && (
              <select
                aria-label="Select device"
                value={activeDevice?.id ?? ""}
                onChange={(e) => {
                  setViewedDeviceId(e.target.value);
                  setSelectedIds(new Set());
                  setFeedback(null);
                }}
                className="rounded-xl border border-brand-border/60 bg-brand-surface px-3 py-2 text-xs font-medium text-brand-glow outline-none transition hover:border-brand focus:border-brand cursor-pointer"
              >
                {devices.map((device) => (
                  <option
                    key={device.id}
                    value={device.id}
                    className="bg-brand-surface text-brand-glow"
                  >
                    {device.deviceName}
                    {device.online
                      ? " (Online)"
                      : device.status === "reconnecting"
                        ? " (Reconnecting)"
                        : " (Offline)"}
                  </option>
                ))}
              </select>
            )}

            {activeDevice && isLocked && (
              <button
                type="button"
                onClick={() => setUnlockingDevice(activeDevice)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-status-offline/40 bg-status-offline/15 px-3.5 py-2 text-xs font-medium text-status-offline transition hover:bg-status-offline/25 cursor-pointer"
              >
                <IconLock size={14} />
                <span>Unlock Device</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                void loadImages(null);
              }}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border/60 bg-brand-surface px-3.5 py-2 text-xs font-medium text-brand-glow/90 transition hover:border-brand hover:text-brand-glow cursor-pointer"
            >
              <IconRefresh size={14} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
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

        {/* Selection Toolbar */}
        {items.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-border/50 bg-brand-surface px-3.5 py-2.5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleSelectAll}
                className="inline-flex items-center gap-2 rounded-lg border border-brand-border/60 bg-brand-card px-3 py-1.5 text-xs font-medium text-brand-glow transition hover:border-brand cursor-pointer"
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded border transition ${
                    allSelected
                      ? "border-brand bg-brand text-brand-base"
                      : "border-brand-glow/40 bg-transparent"
                  }`}
                >
                  {allSelected && <IconCheck size={12} stroke={3} />}
                </span>
                <span>{allSelected ? "Clear Selection" : "Select All"}</span>
              </button>

              {selectedIds.size > 0 && (
                <span className="text-xs text-brand-glow/70">
                  {selectedIds.size} selected
                </span>
              )}
            </div>

            {selectedIds.size > 0 && (
              <div className="flex items-center gap-2">
                {!activeDevice?.online && (
                  <span className="text-[11px] text-brand-glow/50">
                    Device must be online to delete
                  </span>
                )}
                <button
                  type="button"
                  disabled={!canDelete}
                  onClick={() => setConfirmIds(Array.from(selectedIds))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-status-offline/40 bg-status-offline/15 px-3 py-1.5 text-xs font-medium text-status-offline transition hover:bg-status-offline/25 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  <IconTrash size={14} />
                  <span>Delete Selected ({selectedIds.size})</span>
                </button>
              </div>
            )}
          </div>
        )}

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
            {items.map((item) => {
              const isSelected = selectedIds.has(item.imageId);
              return (
                <div
                  key={item.imageId}
                  className={`flex flex-col overflow-hidden rounded-xl border bg-brand-surface transition ${
                    isSelected
                      ? "border-brand ring-1 ring-brand/40"
                      : "border-brand-border/50"
                  }`}
                >
                  <div className="relative flex h-48 items-center justify-center bg-brand-base/30">
                    {/* Checkbox */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelect(item.imageId);
                      }}
                      aria-label={isSelected ? "Deselect image" : "Select image"}
                      className={`absolute left-2.5 top-2.5 z-10 flex h-6 w-6 items-center justify-center rounded-md border backdrop-blur-sm transition cursor-pointer ${
                        isSelected
                          ? "border-brand bg-brand text-brand-base"
                          : "border-brand-glow/40 bg-brand-base/60 text-transparent hover:border-brand-glow"
                      }`}
                    >
                      <IconCheck size={14} stroke={3} />
                    </button>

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
                    <div className="min-w-0 flex-1">
                      <span className="block truncate font-mono text-brand-glow/75">
                        {item.imageId}
                      </span>
                      <span className="text-[10px] text-brand-glow/45">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!canDelete}
                      onClick={() => setConfirmIds([item.imageId])}
                      title={
                        !activeDevice?.online
                          ? "Device must be online to delete"
                          : isLocked
                            ? "Unlock device to delete"
                            : "Delete screenshot"
                      }
                      aria-label={`Delete ${item.imageId}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-brand-glow/55 transition hover:border-status-offline/40 hover:bg-status-offline/10 hover:text-status-offline disabled:cursor-not-allowed disabled:opacity-30 cursor-pointer"
                    >
                      <IconTrash size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Load More Button */}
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

      {/* Delete Confirmation Modal */}
      {confirmIds && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-base/75 px-4 backdrop-blur-sm"
          onClick={() => !deleting && setConfirmIds(null)}
        >
          <div
            className="w-full max-w-md space-y-4 rounded-2xl border border-brand-border/50 bg-brand-surface p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-status-offline/30 bg-status-offline/10 text-status-offline">
                <IconAlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-brand-glow">
                  Delete {confirmIds.length} screenshot
                  {confirmIds.length === 1 ? "" : "s"}?
                </h2>
                <p className="mt-1 text-xs leading-5 text-brand-glow/65">
                  This permanently deletes the selected PNG file
                  {confirmIds.length === 1 ? "" : "s"} from{" "}
                  <span className="text-brand-glow">
                    {activeDevice?.deviceName || "your PC"}
                  </span>{" "}
                  and removes the database record.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmIds(null)}
                className="rounded-xl border border-brand-border/60 bg-brand-card px-4 py-2 text-xs font-medium text-brand-glow/85 transition hover:border-brand hover:text-brand-glow disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-status-offline/40 bg-status-offline/20 px-4 py-2 text-xs font-semibold text-status-offline transition hover:bg-status-offline/30 disabled:opacity-50 cursor-pointer"
              >
                <IconTrash size={14} />
                <span>{deleting ? "Deleting..." : "Delete Permanently"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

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
