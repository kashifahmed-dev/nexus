import { MediaType } from "@/components/Types/AIMsgBoxTypes";
import { IconChevronDown, IconChevronRight } from "@tabler/icons-react";
import { ImageIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

const MediaBox = ({ data }: { data: MediaType }) => {
  const [expanded, setExpanded] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [showFullImage, setShowFullImage] = useState(false);

  return (
    <div className="w-full min-w-0">
      {/* Image Activity Row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="group flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-2 text-left transition-colors hover:bg-white/[0.035]"
      >
        <ImageIcon size={13} className="shrink-0 text-zinc-500" />

        <span className="min-w-0 flex-1 truncate text-[11px] text-zinc-400 group-hover:text-zinc-200">
          {data.caption || "Generated image"}
        </span>

        {expanded ? (
          <IconChevronDown size={13} className="shrink-0 text-zinc-500" />
        ) : (
          <IconChevronRight size={13} className="shrink-0 text-zinc-500" />
        )}
      </button>

      {/* Expanded Image Content */}
      {expanded && (
        <div className="ml-5 mb-2 mt-1 min-w-0">
          <button
            onClick={() => setShowFullImage(true)}
            className="group relative block w-full max-w-120 overflow-hidden rounded-lg border border-white/8 bg-black/20 text-left transition-colors hover:border-white/16"
          >
            <Image
              src={data.imageUrl}
              alt={data.caption || "Nexus media preview"}
              width={800}
              height={600}
              onLoad={() => setLoaded(true)}
              className={`block h-auto max-h-100 w-full object-contain transition-opacity duration-300 ${
                loaded ? "opacity-100" : "opacity-0"
              }`}
            />

            {!loaded && (
              <div className="flex h-48 items-center justify-center">
                <span className="text-xs text-zinc-500">
                  Loading preview...
                </span>
              </div>
            )}

            <div className="absolute right-2 top-2 rounded-md bg-black/60 py-2 px-3 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
              <span className="text-xl text-white">↗</span>
            </div>
          </button>
        </div>
      )}

      {/* Fullscreen Image */}
      {showFullImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm sm:p-8"
          onClick={() => setShowFullImage(false)}
        >
          <Image
            src={data.imageUrl}
            alt={data.caption || "Expanded preview"}
            width={1600}
            height={1200}
            className="h-auto w-auto max-h-[90vh] max-w-[95vw] rounded-lg object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
export default MediaBox;
