"use client";

import {
  IconClock,
  IconDownload,
  IconPlugConnected,
} from "@tabler/icons-react";
import { NEXUS_DOWNLOAD_URL, NEXUS_VERSION } from "@/lib/links";
import { formatRemaining } from "./utils";
import type { McpTokenData } from "./types";

interface McpHeaderProps {
  mcpData: McpTokenData | null;
  now: number;
}

export default function McpHeader({ mcpData, now }: McpHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand/40 bg-brand/15 text-brand-glow ">
          <IconPlugConnected className="h-5 w-5 shrink-0" stroke={1.8} />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-brand-glow">
            Universal Agent MCP Connection
          </h1>
          <p className="text-xs text-brand-glow/65">
            Connect Claude Desktop, Cursor, VS Code, or Antigravity to your
            paired PCs.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <a
          href={NEXUS_DOWNLOAD_URL}
          download
          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border/60 bg-brand-card px-3.5 py-2 text-xs font-semibold text-brand-glow transition hover:border-brand/60 hover:bg-brand-overlay"
        >
          <IconDownload className="h-4 w-4 shrink-0" />
          <span>Download Nexus ({NEXUS_VERSION})</span>
        </a>

        {mcpData && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border/50 bg-brand-surface/70 px-3 py-1 font-mono text-[11px] font-medium text-brand-glow">
            <IconClock className="h-3.5 w-3.5 shrink-0 text-brand-hover" />
            {formatRemaining(mcpData.expiresAt, now)}
          </span>
        )}
      </div>
    </div>
  );
}
