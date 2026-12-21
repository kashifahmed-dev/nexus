"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  IconAlertTriangle,
  IconCheck,
  IconClock,
  IconCopy,
  IconDownload,
  IconPlugConnected,
  IconRefresh,
  IconShieldLock,
  IconSparkles,
} from "@tabler/icons-react";
import { apiRequest } from "@/lib/api";
import { useAuthStore } from "@/store/userData.store";
import { NEXUS_DOWNLOAD_URL, NEXUS_VERSION } from "@/lib/downloads";

interface McpTokenData {
  token: string;
  expiresAt: number | null;
}

type ClientTab = "claude" | "cursor" | "antigravity";

function formatRemaining(expiresAt: number | null, now: number): string {
  if (!expiresAt) return "Active";
  const diff = expiresAt - now;
  if (diff <= 0) return "Expired";

  const totalHours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) return `Expires in ${days}d ${hours}h`;
  if (hours > 0) return `Expires in ${hours}h ${mins}m`;
  return `Expires in ${mins}m`;
}

export default function McpPage() {
  const { token: authToken, _hasHydrated } = useAuthStore();
  const [mcpData, setMcpData] = useState<McpTokenData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<
    "url" | "config" | "prompt" | null
  >(null);
  const [activeTab, setActiveTab] = useState<ClientTab>("claude");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const backendBase = (
    process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:3100/api"
  ).replace(/\/api\/?$/, "");

  const loadToken = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await apiRequest<McpTokenData>("/mcp/token");
    setLoading(false);
    if (res.success && res.data?.token) {
      setMcpData(res.data);
    } else {
      setError(res.msg || "Failed to load MCP endpoint.");
    }
  }, []);

  useEffect(() => {
    if (!authToken || !_hasHydrated) return;
    loadToken();
  }, [authToken, _hasHydrated, loadToken]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const handleConfirmRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setError(null);
    const res = await apiRequest<McpTokenData>("/mcp/refresh", {
      method: "POST",
    });
    setRefreshing(false);
    setConfirmOpen(false);

    if (res.success && res.data?.token) {
      setMcpData(res.data);
    } else {
      setError(res.msg || "Failed to refresh MCP token.");
    }
  };
  const token = mcpData?.token ?? "";
  const toCopyUrl: string = `${backendBase}/mcp?token=${token}`;

  const toCopyconfigSnippet = JSON.stringify(
    activeTab === "cursor"
      ? {
          mcpServers: {
            nexus: {
              url: `${backendBase}/mcp`,
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          },
        }
      : {
          mcpServers: {
            nexus: {
              url: toCopyUrl,
            },
          },
        },
    null,
    2,
  );
  const mcpUrl = mcpData?.token
    ? `${backendBase}/mcp?token=${mcpData.token.slice(0, 5)}...${mcpData.token.slice(-5)}`
    : `${backendBase}/mcp?token=...`;

  const configSnippet = JSON.stringify(
    activeTab === "cursor"
      ? {
          mcpServers: {
            nexus: {
              url: `${backendBase}/mcp`,
              headers: {
                Authorization: `Bearer ${mcpData?.token.slice(0, 5) || ""}...${mcpData?.token.slice(-5) || ""}`,
              },
            },
          },
        }
      : {
          mcpServers: {
            nexus: {
              url: mcpUrl,
            },
          },
        },
    null,
    2,
  );

  const toCopyAgentPrompt = `Add the Nexus MCP server to your MCP configuration using Streamable HTTP with this endpoint URL:\n${toCopyUrl}\n\nAfter adding it, verify the connection by listing the available Nexus tools and running a quick read-only test call (such as checking connected devices). Confirm the setup once complete.`;
  const displayAgentPrompt = `Add the Nexus MCP server to your MCP configuration using Streamable HTTP with this endpoint URL:\n${mcpUrl}\n\nAfter adding it, verify the connection by listing the available Nexus tools and running a quick read-only test call (such as checking connected devices). Confirm the setup once complete.`;

  const handleCopy = async (
    text: string,
    kind: "url" | "config" | "prompt",
  ) => {
    await navigator.clipboard.writeText(text);
    setCopiedType(kind);
    setTimeout(() => setCopiedType(null), 2000);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-brand-base px-4 py-8 text-brand-glow sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        {/* Header */}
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

        {error && (
          <div className="rounded-xl border border-status-offline/30 bg-status-offline/10 px-4 py-3 text-xs text-status-offline">
            {error}
          </div>
        )}

        {/* Main Glass Card */}
        <section className="rounded-2xl border border-brand-border/40 bg-brand-surface/70 p-5  backdrop-blur-xl space-y-5">
          <div className="flex items-center gap-2">
            <IconSparkles
              className="h-4 w-4 shrink-0 text-brand-hover"
              stroke={1.8}
            />
            <h2 className="text-sm font-semibold text-brand-glow">
              Your Universal MCP Endpoint
            </h2>
          </div>

          {loading ? (
            <div className="rounded-xl border border-brand-border/30 bg-brand-base/60 py-8 text-center text-xs font-semibold text-brand-glow/65 animate-pulse">
              Preparing your encrypted MCP endpoint...
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 overflow-x-auto rounded-xl border border-brand-border/40 bg-brand-base/70 px-3.5 py-2.5 font-mono text-xs text-brand-glow">
                <span className="whitespace-nowrap">{mcpUrl}</span>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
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
                  onClick={() => handleCopy(toCopyUrl, "url")}
                  disabled={!mcpData?.token}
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

          {/* Client Tabs */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "claude", label: "Claude Desktop" },
                  { id: "cursor", label: "Cursor / VS Code" },
                  { id: "antigravity", label: "Antigravity / Universal" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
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
                onClick={() => handleCopy(toCopyconfigSnippet, "config")}
                disabled={!mcpData?.token}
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
                {configSnippet}
              </pre>
            </div>
          </div>

          {/* Security Note */}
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

        {/* Quick Setup Guides */}
        <section className="grid gap-4 md:grid-cols-2">
          {/* ChatGPT Setup Guide */}
          <div className="rounded-2xl border border-brand-border/40 bg-brand-surface/70 p-5 backdrop-blur-xl space-y-4">
            <div className="flex items-center gap-2">
              <IconPlugConnected
                className="h-4 w-4 shrink-0 text-brand-hover"
                stroke={1.8}
              />
              <h2 className="text-sm font-semibold text-brand-glow">
                Connect with ChatGPT
              </h2>
            </div>

            <ol className="space-y-2.5 text-xs leading-relaxed text-brand-glow/75">
              {[
                {
                  step: "Open ChatGPT",
                  detail: "Launch ChatGPT and navigate to the Plugins section.",
                },
                {
                  step: "Add custom MCP",
                  detail: "Click the option to add a custom MCP server.",
                },
                {
                  step: "Configure details",
                  detail:
                    "Enter a name (e.g., Nexus), paste your Universal MCP URL from above, and select No Auth.",
                },
                {
                  step: "Create plugin",
                  detail:
                    "Click Create Plugin to finalize and connect your paired PCs.",
                },
              ].map((item, idx) => (
                <li key={item.step} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-brand/40 bg-brand/15 font-mono text-[10px] font-semibold text-brand-glow">
                    {idx + 1}
                  </span>
                  <span>
                    <span className="font-semibold text-brand-glow">
                      {item.step}:
                    </span>{" "}
                    {item.detail}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          {/* Coding Agents Setup Prompt */}
          <div className="rounded-2xl border border-brand-border/40 bg-brand-surface/70 p-5 backdrop-blur-xl flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <IconSparkles
                    className="h-4 w-4 shrink-0 text-brand-hover"
                    stroke={1.8}
                  />
                  <h2 className="text-sm font-semibold text-brand-glow">
                    Connect with Coding Agents
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(toCopyAgentPrompt, "prompt")}
                  disabled={!mcpData?.token}
                  title="Copy setup prompt"
                  aria-label="Copy setup prompt"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-brand-border/50 bg-brand-card px-2.5 py-1.5 text-[11px] font-semibold text-brand-glow transition hover:border-brand/50 hover:bg-brand-overlay active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  {copiedType === "prompt" ? (
                    <>
                      <IconCheck className="h-3.5 w-3.5 shrink-0 text-status-online" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <IconCopy className="h-3.5 w-3.5 shrink-0" />
                      <span>Copy Prompt</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs leading-relaxed text-brand-glow/65">
                Using VS Code, Cursor, Antigravity, or another coding agent?
                Paste this prompt directly into the agent chat to configure and
                verify Nexus automatically.
              </p>

              <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-xl border border-brand-border/30 bg-brand-base/75 p-3.5 font-mono text-[11px] leading-relaxed text-brand-glow/85">
                {displayAgentPrompt}
              </pre>
            </div>
          </div>
        </section>
      </div>

      {/* Refresh Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-base/70 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-brand-border/50 bg-brand-surface p-6  space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-status-sudo/30 bg-status-sudo/10 text-status-sudo">
                <IconAlertTriangle className="h-5 w-5 shrink-0" />
              </div>
              <div>
                <h3 className="text-base font-bold text-brand-glow">
                  Refresh MCP Token?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-brand-glow/65">
                  Doing this will immediately disconnect all active MCP client
                  connections of Nexus (Claude Desktop, Cursor, VS Code,
                  Antigravity), and you will have to re-setup them with the new
                  URL.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={refreshing}
                className="rounded-xl border border-brand-border/50 bg-brand-card px-4 py-2 text-xs font-medium text-brand-glow/75 transition hover:text-brand-glow cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRefresh}
                disabled={refreshing}
                className="rounded-xl bg-status-offline px-4 py-2 text-xs font-semibold text-brand-glow transition hover:bg-status-offline active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {refreshing ? "Refreshing..." : "Confirm Refresh"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
