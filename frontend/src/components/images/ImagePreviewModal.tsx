"use client";

import Image from "next/image";
import { IconX } from "@tabler/icons-react";
import Modal from "@/components/ui/Modal";

interface ImagePreviewModalProps {
  src: string | null;
  onClose: () => void;
}

export default function ImagePreviewModal({
  src,
  onClose,
}: ImagePreviewModalProps) {
  return (
    <Modal
      open={Boolean(src)}
      onClose={onClose}
      ariaLabel="Screenshot preview"
      maxWidthClassName="max-w-5xl"
      overlayClassName="bg-brand-base/85 p-4"
    >
      {src && (
        <div className="relative flex items-center justify-center">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-brand-border/60 bg-brand-base/80 text-brand-glow/80 backdrop-blur-sm transition hover:border-brand hover:text-brand-glow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand cursor-pointer"
          >
            <IconX size={18} />
          </button>
          <Image
            src={src}
            alt="Screenshot preview"
            width={1600}
            height={1200}
            unoptimized
            className="h-auto max-h-[88vh] w-auto max-w-full rounded-xl border border-brand-border/40 object-contain shadow-2xl"
          />
        </div>
      )}
    </Modal>
  );
}
