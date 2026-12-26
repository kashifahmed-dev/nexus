"use client";

import Image from "next/image";

interface ImagePreviewModalProps {
  src: string;
  onClose: () => void;
}

export default function ImagePreviewModal({
  src,
  onClose,
}: ImagePreviewModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-base/85 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <Image
        src={src}
        alt="Screenshot preview"
        width={1600}
        height={1200}
        unoptimized
        className="h-auto max-h-[90vh] w-auto max-w-[95vw] rounded-lg object-contain"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}
