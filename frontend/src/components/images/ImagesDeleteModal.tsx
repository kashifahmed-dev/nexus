"use client";

import { IconTrash } from "@tabler/icons-react";
import ConfirmModal from "@/components/ui/ConfirmModal";

interface ImagesDeleteModalProps {
  open: boolean;
  count: number;
  deviceName?: string;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ImagesDeleteModal({
  open,
  count,
  deviceName,
  deleting,
  onCancel,
  onConfirm,
}: ImagesDeleteModalProps) {
  return (
    <ConfirmModal
      open={open}
      title={`Delete ${count} screenshot${count === 1 ? "" : "s"}?`}
      description={
        <>
          This permanently deletes the selected PNG file
          {count === 1 ? "" : "s"} from{" "}
          <span className="text-brand-glow">{deviceName || "your PC"}</span> and
          removes the database record.
        </>
      }
      confirmLabel="Delete Permanently"
      pendingLabel="Deleting..."
      pending={deleting}
      tone="danger"
      confirmIcon={<IconTrash size={14} />}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
