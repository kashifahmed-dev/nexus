"use client";

import dynamic from "next/dynamic";
import { IconAlertTriangle, IconTrash } from "@tabler/icons-react";

const ConfirmModal = dynamic(() => import("@/components/ui/ConfirmModal"), {
  ssr: false,
});

interface DeviceDangerZoneCardProps {
  deviceName: string;
  confirmRevoke: boolean;
  revoking: boolean;
  onOpenConfirm: () => void;
  onCloseConfirm: () => void;
  onConfirmRevoke: () => void;
}

export default function DeviceDangerZoneCard({
  deviceName,
  confirmRevoke,
  revoking,
  onOpenConfirm,
  onCloseConfirm,
  onConfirmRevoke,
}: DeviceDangerZoneCardProps) {
  return (
    <>
      <section className="rounded-2xl border border-status-offline/30 bg-status-offline/5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <IconAlertTriangle
              size={18}
              className="mt-0.5 shrink-0 text-status-offline"
            />
            <div>
              <h2 className="text-sm font-semibold text-status-offline">
                Revoke Device
              </h2>
              <p className="mt-0.5 text-xs text-brand-glow/65">
                Permanently unlink this PC from your Nexus account and
                invalidate its device token.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenConfirm}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-status-offline/40 bg-status-offline/15 px-4 py-2 text-xs font-medium text-status-offline transition hover:bg-status-offline/25 cursor-pointer"
          >
            <IconTrash size={15} />
            <span>Revoke Device</span>
          </button>
        </div>
      </section>

      <ConfirmModal
        open={confirmRevoke}
        title="Revoke device?"
        description={`This will permanently unlink "${deviceName}" from your Nexus account and invalidate its device token.`}
        confirmLabel="Revoke Device"
        confirmLoadingLabel="Revoking..."
        loading={revoking}
        variant="danger"
        onCancel={onCloseConfirm}
        onConfirm={onConfirmRevoke}
      />
    </>
  );
}
