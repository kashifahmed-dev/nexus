"use client";

import { apiRequest } from "@/lib/api";
import { MediaType } from "@/components/Types/AIMsgBoxTypes";
import { useDeviceStore } from "@/store/device.store";
import {
  IconChevronDown,
  IconChevronRight,
  IconEye,
  IconLock,
} from "@tabler/icons-react";
import { ImageIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

const MediaBox = ({ data }: { data: MediaType }) => {
  const [expanded, setExpanded] = useState(false);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isDeleted, setIsDeleted] = useState(Boolean(data.isDeleted));
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showFullImage, setShowFullImage] = useState(false);

  const devices = useDeviceStore((s) => s.devices);
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId);
  const setUnlockingDevice = useDeviceStore((s) => s.setUnlockingDevice);

  const targetDevice = devices.find(
    (d) => d.id === (data.deviceId || selectedDeviceId),
  );
  const isLocked = Boolean(targetDevice?.hasPin && !targetDevice?.isUnlocked);

  const handleRevealImage = async () => {
    if (!data.imageId || isDeleted || !targetDevice) return;

    if (isLocked) {
      setUnlockingDevice(targetDevice);
      return;
    }

    if (!targetDevice.online) {
      setErrorMsg("Device is offline. Connect PC to view local screenshot.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    const res = await apiRequest<{
      images: Array<{
        imageId: string;
        base64: string | null;
        isDeleted: boolean;
      }>;
    }>("/devices/get-images", {
      method: "POST",
      body: {
        deviceId: targetDevice.id,
        imageIds: [data.imageId],
      },
    });
    setLoading(false);

    if (!res.success || !res.data?.images?.length) {
      setErrorMsg(res.msg || "Failed to fetch screenshot from device.");
      return;
    }

    const item = res.data.images[0];
    if (item.isDeleted || !item.base64) {
      setIsDeleted(true);
      return;
    }

    setImageSrc(`data:image/png;base64,${item.base64}`);
  };

  return (
    <div className="w-full min-w-0">
      {/* Image Activity Row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="group flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-2 text-left transition-colors hover:bg-brand-glow/[0.035]"
      >
        <ImageIcon size={13} className="shrink-0 text-brand-glow/50" />

        <span className="min-w-0 flex-1 truncate text-[11px] text-brand-glow/65 group-hover:text-brand-glow/90">
          {data.caption || "Desktop screenshot"}
        </span>

        {expanded ? (
          <IconChevronDown size={13} className="shrink-0 text-brand-glow/50" />
        ) : (
          <IconChevronRight size={13} className="shrink-0 text-brand-glow/50" />
        )}
      </button>

      {/* Expanded Image Content */}
      {expanded && (
        <div className="ml-5 mb-2 mt-1 min-w-0">
          {imageSrc ? (
            <button
              onClick={() => setShowFullImage(true)}
              className="group relative block w-full max-w-120 overflow-hidden rounded-lg border border-brand-glow/8 bg-brand-base/20 text-left transition-colors hover:border-brand-glow/16"
            >
              <Image
                src={imageSrc}
                alt={data.caption || "Nexus media preview"}
                width={800}
                height={600}
                unoptimized
                className="block h-auto max-h-100 w-full object-contain"
              />
              <div className="absolute right-2 top-2 rounded-md bg-brand-base/60 px-3 py-2 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                <span className="text-xl text-brand-glow">↗</span>
              </div>
            </button>
          ) : isDeleted || !data.imageId ? (
            <div className="flex w-full max-w-120 flex-col gap-1.5 rounded-lg border border-brand-glow/8 bg-brand-base/20 px-4 py-3 text-xs text-brand-glow/65">
              <span>Image was deleted from device</span>
              {data.summary && (
                <p className="text-[11px] text-brand-glow/50">{data.summary}</p>
              )}
            </div>
          ) : (
            <div className="flex w-full max-w-120 flex-col gap-2.5 rounded-lg border border-brand-border/40 bg-brand-card/60 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-brand-glow">
                    Private Local Screenshot
                  </p>
                  <p className="truncate text-[11px] text-brand-glow/65">
                    Stored on {targetDevice?.deviceName || "your PC"} •{" "}
                    {data.imageId}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRevealImage}
                  disabled={loading}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-brand-border/60 bg-brand-overlay px-3 py-1.5 text-xs font-medium text-brand-glow transition hover:border-brand hover:text-brand-glow disabled:opacity-50 cursor-pointer"
                >
                  {isLocked ? <IconLock size={14} /> : <IconEye size={14} />}
                  <span>
                    {loading
                      ? "Loading..."
                      : isLocked
                        ? "Unlock to View"
                        : "View"}
                  </span>
                </button>
              </div>

              {data.summary && (
                <p className="text-[11px] leading-relaxed text-brand-glow/65">
                  {data.summary}
                </p>
              )}

              {errorMsg && (
                <p className="text-[11px] text-status-sudo">{errorMsg}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Fullscreen Image */}
      {showFullImage && imageSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-base/85 p-4 backdrop-blur-sm sm:p-8"
          onClick={() => setShowFullImage(false)}
        >
          <Image
            src={imageSrc}
            alt={data.caption || "Expanded preview"}
            width={1600}
            height={1200}
            unoptimized
            className="h-auto w-auto max-h-[90vh] max-w-[95vw] rounded-lg object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
export default MediaBox;
