"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { useAuthStore } from "@/store/userData.store";
import McpHeader from "@/components/mcp/McpHeader";
import McpEndpointCard from "@/components/mcp/McpEndpointCard";
import McpSetupGuides from "@/components/mcp/McpSetupGuides";
import McpRefreshModal from "@/components/mcp/McpRefreshModal";
import { buildMcpSnippets } from "@/components/mcp/utils";
import type {
  ClientTab,
  CopiedType,
  McpTokenData,
} from "@/components/mcp/types";

export default function McpPage() {
  const { token: authToken, _hasHydrated } = useAuthStore();
  const [mcpData, setMcpData] = useState<McpTokenData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<CopiedType>(null);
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

  const handleCopy = async (
    text: string,
    kind: "url" | "config" | "prompt",
  ) => {
    await navigator.clipboard.writeText(text);
    setCopiedType(kind);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const token = mcpData?.token ?? "";
  const snippets = buildMcpSnippets(backendBase, token, activeTab);

  return (
    <div className="flex-1 overflow-y-auto bg-brand-base px-4 py-8 text-brand-glow sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <McpHeader mcpData={mcpData} now={now} />

        {error && (
          <div className="rounded-xl border border-status-offline/30 bg-status-offline/10 px-4 py-3 text-xs text-status-offline">
            {error}
          </div>
        )}

        <McpEndpointCard
          loading={loading}
          refreshing={refreshing}
          hasToken={Boolean(mcpData?.token)}
          displayUrl={snippets.displayUrl}
          toCopyUrl={snippets.toCopyUrl}
          displayConfig={snippets.displayConfig}
          toCopyConfig={snippets.toCopyConfig}
          activeTab={activeTab}
          copiedType={copiedType}
          onSelectTab={setActiveTab}
          onCopy={handleCopy}
          onRequestRefresh={() => setConfirmOpen(true)}
        />

        <McpSetupGuides
          hasToken={Boolean(mcpData?.token)}
          copiedType={copiedType}
          displayPrompt={snippets.displayPrompt}
          toCopyPrompt={snippets.toCopyPrompt}
          onCopy={handleCopy}
        />
      </div>

      {confirmOpen && (
        <McpRefreshModal
          refreshing={refreshing}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={handleConfirmRefresh}
        />
      )}
    </div>
  );
}
