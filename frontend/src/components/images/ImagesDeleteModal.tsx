"use client";

import { IconAlertTriangle, IconTrash } from "@tabler/icons-react";

interface ImagesDeleteModalProps {
  count: number;
  deviceName?: string;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ImagesDeleteModal({
  count,
  deviceName,
  deleting,
  onCancel,
  onConfirm,
}: ImagesDeleteModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-base/75 px-4 backdrop-blur-sm"
      onClick={() => !deleting && onCancel()}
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
              Delete {count} screenshot{count === 1 ? "" : "s"}?
            </h2>
            <p className="mt-1 text-xs leading-5 text-brand-glow/65">
              This permanently deletes the selected PNG file
              {count === 1 ? "" : "s"} from{" "}
              <span className="text-brand-glow">
                {deviceName || "your PC"}
              </span>{" "}
              and removes the database record.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="rounded-xl border border-brand-border/60 bg-brand-card px-4 py-2 text-xs font-medium text-brand-glow/85 transition hover:border-brand hover:text-brand-glow disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-xl border border-status-offline/40 bg-status-offline/20 px-4 py-2 text-xs font-semibold text-status-offline transition hover:bg-status-offline/30 disabled:opacity-50 cursor-pointer"
          >
            <IconTrash size={14} />
            <span>{deleting ? "Deleting..." : "Delete Permanently"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
