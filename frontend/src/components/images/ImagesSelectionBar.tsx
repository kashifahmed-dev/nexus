"use client";

import { IconCheck, IconTrash } from "@tabler/icons-react";

interface ImagesSelectionBarProps {
  allSelected: boolean;
  selectedCount: number;
  deviceOnline: boolean;
  canDelete: boolean;
  onToggleSelectAll: () => void;
  onDeleteSelected: () => void;
}

export default function ImagesSelectionBar({
  allSelected,
  selectedCount,
  deviceOnline,
  canDelete,
  onToggleSelectAll,
  onDeleteSelected,
}: ImagesSelectionBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-border/50 bg-brand-surface px-3.5 py-2.5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSelectAll}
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

        {selectedCount > 0 && (
          <span className="text-xs text-brand-glow/70">
            {selectedCount} selected
          </span>
        )}
      </div>

      {selectedCount > 0 && (
        <div className="flex items-center gap-2">
          {!deviceOnline && (
            <span className="text-[11px] text-brand-glow/50">
              Device must be online to delete
            </span>
          )}
          <button
            type="button"
            disabled={!canDelete}
            onClick={onDeleteSelected}
            className="inline-flex items-center gap-1.5 rounded-lg border border-status-offline/40 bg-status-offline/15 px-3 py-1.5 text-xs font-medium text-status-offline transition hover:bg-status-offline/25 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <IconTrash size={14} />
            <span>Delete Selected ({selectedCount})</span>
          </button>
        </div>
      )}
    </div>
  );
}
