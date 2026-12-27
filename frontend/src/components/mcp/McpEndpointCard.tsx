"use client";

import {
  IconCheck,
  IconCopy,
  IconRefresh,
  IconShieldLock,
  IconSparkles,
} from "@tabler/icons-react";
import type { ClientTab, CopiedType } from "./types";

const CLIENT_TABS: ReadonlyArray<{ id: ClientTab; label: string }> = [
  { id: "claude", label: "Claude Desktop" },
  { id: "cursor", label: "Cursor / VS Code" },
  { id: "antigravity", label: "Antigravity / Universal" },
];

interface McpEndpointCardProps {
  loading: boolean;
  refreshing: boolean;
  hasToken: boolean;
  displayUrl: string;
  toCopyUrl: string;
  displayConfig: string;
  toCopyConfig: string;
  activeTab: ClientTab;
  copiedType: CopiedType;
  onSelectTab: (tab: ClientTab) => void;
  onCopy: (text: string, kind: "url" | "config" | "prompt") => void;
  onRequestRefresh: () => void;
}

export default function McpEndpointCard({
  loading,
  refreshing,
  hasToken,
  displayUrl,
  toCopyUrl,
  displayConfig,
  toCopyConfig,
  activeTab,
  copiedType,
  onSelectTab,
  onCopy,
  onRequestRefresh,
}: McpEndpointCardProps) {
  return (
    <section className="rounded-2xl border border-brand-border/40 bg-brand-surface/70 p-5  backdrop-blur-xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <IconSparkles
            className="h-4 w-4 shrink-0 text-brand-hover"
            stroke={1.8}
          />
          <h2 className="text-sm font-semibold text-brand-glow">
            Static Token Endpoint
          </h2>
        </div>
        <span className="rounded-full border border-brand-border/40 bg-brand-base/60 px-2.5 py-0.5 text-[11px] font-medium text-brand-glow/65">
          Fallback / CLI
        </span>
      </div>

      {loading ? (
        <div className="rounded-xl border border-brand-border/30 bg-brand-base/60 py-8 text-center text-xs font-semibold text-brand-glow/65 animate-pulse">
          Preparing your encrypted MCP endpoint...
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1 overflow-x-auto rounded-xl border border-brand-border/40 bg-brand-base/70 px-3.5 py-2.5 font-mono text-xs text-brand-glow">
            <span className="whitespace-nowrap">{displayUrl}</span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onRequestRefresh}
              disabled={refreshing}
              title="Refresh MCP token"
              aria-label="Refresh MCP token"
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border/50 bg-brand-card px-3.5 py-2.5 text-xs font-semibold text-brand-glow/90 transition-all duration-150 hover:border-brand/50 hover:bg-brand-overlay hover:text-brand-glow active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <IconRefresh
                className={`h-3.5 w-3.5 shrink-0 ${refreshing ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => onCopy(toCopyUrl, "url")}
              disabled={!hasToken}
              title="Copy Universal MCP URL"
              aria-label="Copy Universal MCP URL"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2.5 text-xs text-brand-base font-semibold transition-all duration-150 hover:bg-brand-hover  active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {copiedType === "url" ? (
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
        </div>
      )}

      <div className="space-y-3 pt-2">
        <div className="flex flex-wrap items-center gap-2">
          {CLIENT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              title={tab.label}
              aria-pressed={activeTab === tab.id}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-150 cursor-pointer ${
                activeTab === tab.id
                  ? "border-brand/50 bg-brand/20 text-brand-glow"
                  : "border-brand-border/30 bg-brand-base/40 text-brand-glow/65 hover:text-brand-glow/90"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative rounded-xl border border-brand-border/30 bg-brand-base/75 p-4">
          <button
            type="button"
            onClick={() => onCopy(toCopyConfig, "config")}
            disabled={!hasToken}
            title="Copy JSON config"
            aria-label="Copy JSON config"
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-brand-border/40 bg-brand-surface/80 text-brand-glow/65 transition-all hover:border-brand/50 hover:text-brand-hover active:scale-95 cursor-pointer"
          >
            {copiedType === "config" ? (
              <IconCheck className="h-4 w-4 shrink-0 text-status-online" />
            ) : (
              <IconCopy className="h-4 w-4 shrink-0" />
            )}
          </button>
          <pre className="overflow-x-auto pr-10 font-mono text-xs leading-relaxed text-brand-glow/90">
            {displayConfig}
          </pre>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-brand-border/30 bg-brand-base/50 p-3.5 text-xs text-brand-glow/65">
        <IconShieldLock className="mt-0.5 h-4 w-4 shrink-0 text-brand-hover" />
        <p>
          Every MCP tool call is still protected by your{" "}
          <span className="font-semibold text-brand-glow/90">
            4-digit Sudo PIN lock
          </span>
          ,{" "}
          <span className="font-semibold text-brand-glow/90">
            Companion Service switch
          </span>
          , and{" "}
          <span className="font-semibold text-brand-glow/90">
            Tool Permissions
          </span>
          . Keep your URL private and refresh it anytime if exposed.
          <span className="font-bold text-red-400 m-2">
            Treat it as the PASSWORD !
          </span>
        </p>
      </div>
    </section>
  );
}
