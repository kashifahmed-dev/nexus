"use client";

import Image from "next/image";
import { IconCheck, IconEye, IconLock, IconTrash } from "@tabler/icons-react";
import type { DeviceImageItem } from "./types";

interface ImageCardProps {
  item: DeviceImageItem;
  isSelected: boolean;
  isLocked: boolean;
  deviceOnline: boolean;
  canDelete: boolean;
  onToggleSelect: (imageId: string) => void;
  onPreview: (src: string) => void;
  onUnlock: () => void;
  onDelete: (imageId: string) => void;
}

export default function ImageCard({
  item,
  isSelected,
  isLocked,
  deviceOnline,
  canDelete,
  onToggleSelect,
  onPreview,
  onUnlock,
  onDelete,
}: ImageCardProps) {
  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border bg-brand-surface transition ${
        isSelected
          ? "border-brand ring-1 ring-brand/40"
          : "border-brand-border/50"
      }`}
    >
      <div className="relative flex h-48 items-center justify-center bg-brand-base/30">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect(item.imageId);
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
            onClick={() => onPreview(`data:image/png;base64,${item.base64}`)}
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
            onClick={onUnlock}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-border/60 bg-brand-card px-3 py-1.5 text-xs text-brand-glow hover:text-brand-glow cursor-pointer"
          >
            <IconLock size={14} />
            <span>Locked</span>
          </button>
        ) : !deviceOnline ? (
          <span className="text-xs text-brand-glow/50">Device offline</span>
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
          onClick={() => onDelete(item.imageId)}
          title={
            !deviceOnline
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
}
