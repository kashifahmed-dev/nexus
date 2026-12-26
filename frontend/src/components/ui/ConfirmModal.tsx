"use client";

import type { ReactNode } from "react";
import { IconAlertTriangle } from "@tabler/icons-react";
import Modal from "./Modal";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  pendingLabel?: string;
  cancelLabel?: string;
  pending?: boolean;
  tone?: "danger" | "warning";
  confirmIcon?: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  pendingLabel = "Working...",
  cancelLabel = "Cancel",
  pending = false,
  tone = "danger",
  confirmIcon,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  const iconTone =
    tone === "warning"
      ? "border-status-sudo/30 bg-status-sudo/10 text-status-sudo"
      : "border-status-offline/30 bg-status-offline/10 text-status-offline";

  const confirmTone =
    tone === "warning"
      ? "border-status-offline/40 bg-status-offline text-brand-glow hover:bg-status-offline/90"
      : "border-status-offline/40 bg-status-offline/20 text-status-offline hover:bg-status-offline/30";

  return (
    <Modal
      open={open}
      onClose={onCancel}
      closeDisabled={pending}
      ariaLabel={title}
    >
      <div className="space-y-4 rounded-2xl border border-brand-border/50 bg-brand-surface p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconTone}`}
          >
            <IconAlertTriangle className="h-5 w-5 shrink-0" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-brand-glow">{title}</h2>
            <p className="mt-1 text-xs leading-5 text-brand-glow/65">
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={pending}
            onClick={onCancel}
            className="rounded-xl border border-brand-border/60 bg-brand-card px-4 py-2 text-xs font-medium text-brand-glow/85 transition hover:border-brand hover:text-brand-glow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onConfirm}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-status-offline disabled:opacity-50 cursor-pointer ${confirmTone}`}
          >
            {confirmIcon}
            <span>{pending ? pendingLabel : confirmLabel}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
