"use client";

import { IconCheck, IconCopy, IconShieldCheck } from "@tabler/icons-react";
import type { CopiedType } from "./types";
import McpConnectGuide from "./McpConnectGuide";

interface McpOAuthCardProps {
  oauthUrl: string;
  copiedType: CopiedType;
  onCopy: (text: string, kind: "oauth") => void;
}

export default function McpOAuthCard({
  oauthUrl,
  copiedType,
  onCopy,
}: McpOAuthCardProps) {
  return (
    <section className="space-y-4 rounded-2xl border border-brand/40 bg-brand-surface/80 p-5 backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <IconShieldCheck
            className="h-4 w-4 shrink-0 text-brand-hover"
            stroke={1.9}
          />
          <h2 className="text-sm font-semibold text-brand-glow">
            OAuth 2.1 Endpoint
          </h2>
        </div>
        <span className="rounded-full border border-brand/40 bg-brand/15 px-2.5 py-0.5 text-[11px] font-semibold text-brand-glow">
          Recommended
        </span>
      </div>

      <p className="text-xs leading-relaxed text-brand-glow/70">
        Paste this URL into{" "}
        <span className="font-semibold text-brand-glow/90">
          Claude, ChatGPT, Gemini, or MCP Inspector
        </span>
        . No secret token goes in the URL — you&apos;ll sign in and approve
        access in the browser.
      </p>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 overflow-x-auto rounded-xl border border-brand-border/40 bg-brand-base/75 px-3.5 py-2.5 font-mono text-xs text-brand-glow">
          <span className="whitespace-nowrap">{oauthUrl}</span>
        </div>

        <button
          type="button"
          onClick={() => onCopy(oauthUrl, "oauth")}
          title="Copy OAuth MCP URL"
          aria-label="Copy OAuth MCP URL"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-xs font-semibold text-brand-base transition-all duration-150 hover:bg-brand-hover active:scale-95 cursor-pointer"
        >
          {copiedType === "oauth" ? (
            <>
              <IconCheck className="h-3.5 w-3.5 shrink-0" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <IconCopy className="h-3.5 w-3.5 shrink-0" />
              <span>Copy URL</span>
            </>
          )}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-brand-glow/60">
        <span className="rounded-lg border border-brand-border/30 bg-brand-base/50 px-2.5 py-1 font-mono">
          PKCE (S256)
        </span>
        <span className="rounded-lg border border-brand-border/30 bg-brand-base/50 px-2.5 py-1 font-mono">
          Auto-refresh tokens
        </span>
        <span className="rounded-lg border border-brand-border/30 bg-brand-base/50 px-2.5 py-1 font-mono">
          No token in URL
        </span>
      </div>

      <McpConnectGuide oauthUrl={oauthUrl} />
    </section>
  );
}
