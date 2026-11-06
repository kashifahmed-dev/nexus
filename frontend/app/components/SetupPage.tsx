"use client";

import React, { useState, useEffect } from "react";
import { useUserCredentials } from "../store/useUserCredentials";
import { Check, Copy, Sparkles, Laptop, RefreshCw } from "lucide-react";
import useData from "../store/useData";

const SetupPage = () => {
  const userSessionToken = useUserCredentials((state) => state.token);
  const openDownloadAlert = useData((state) => state.openDownloadAlert);

  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"claude" | "cursor" | "python">(
    "claude",
  );
  const [token, setToken] = useState("");

  const backendUrl =
    process.env.NEXT_PUBLIC_BACKEND_URL;

  const mcpUrl = `${backendUrl}/mcp/sse?token=${token || "YOUR_TOKEN"}`;
  const tokenToShow = token
    ? `${token.slice(0, 15)}...${token.slice(-10)}`
    : "Fetching fresh token...";
  const urlToShow = `${backendUrl}/mcp/sse?token=${tokenToShow}`;

  const claudeConfigToShow = JSON.stringify(
    {
      mcpServers: {
        nexus: {
          url: urlToShow,
        },
      },
    },
    null,
    2,
  );

  const claudeConfig = JSON.stringify(
    {
      mcpServers: {
        nexus: {
          url: mcpUrl,
        },
      },
    },
    null,
    2,
  );

  const handleRefreshToken = async () => {
    if (!userSessionToken) return;
    try {
      setIsLoading(true);
      const res = await fetch(`${backendUrl}/api/mcp/token/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${userSessionToken}`,
        },
      });
      const data = await res.json();
      if (data.refreshToken) {
        setToken(data.refreshToken);
      }
    } catch (err) {
      console.error("Failed to refresh MCP token:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-fetch fresh token on page visit
  useEffect(() => {
    if (userSessionToken && !token) {
      handleRefreshToken();
    }
  }, [userSessionToken]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8 text-white">
      {/* 1. Desktop App Setup */}
      <div className="p-6 rounded-2xl bg-zinc-900/60 border border-brand-border/40 space-y-3">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Laptop className="w-5 h-5 text-brand-hover" />
          1. Nexus Desktop Companion
        </h2>
        <p className="text-sm text-zinc-400">
          Download and install the Nexus Desktop Now. Apne Windows PC ko control
          karne ke liye companion install karein aur Dashboard se Pair karein.
        </p>
        <button
          onClick={openDownloadAlert}
          className="px-4 py-2 bg-brand/20 hover:bg-brand/30 border border-brand-border/60 text-brand-glow text-xs font-semibold rounded-xl transition cursor-pointer"
        >
          Download Desktop Companion (.exe)
        </button>
      </div>

      {/* 2. Universal MCP Server Setup */}
      <div className="p-6 rounded-2xl bg-zinc-900/60 border border-brand-border/40 space-y-6">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2 text-brand-glow">
            <Sparkles className="w-5 h-5 text-brand-hover" />
            2. Universal Agent MCP Connection
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Setup the MCP for any Universal Agent (Claude Desktop, Cursor, VS
            Code, Python SDK).
          </p>
        </div>

        {/* Universal URL Box */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-zinc-300">
            Your Universal MCP Endpoint
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={urlToShow}
              className="w-full bg-black/60 border border-brand-border/50 rounded-xl px-4 py-2.5 text-xs font-mono text-purple-300 focus:outline-none"
            />
            <button
              onClick={handleRefreshToken}
              disabled={isLoading}
              className="px-3.5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition cursor-pointer shrink-0 disabled:opacity-50"
              title="Regenerate Fresh 10-Day Token"
            >
              <RefreshCw
                className={`w-4 h-4 ${isLoading ? "animate-spin text-brand-hover" : ""}`}
              />
              <span>Refresh</span>
            </button>
            <button
              onClick={() => handleCopy(mcpUrl)}
              className="px-4 py-2.5 bg-brand-primary hover:bg-brand-hover text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition cursor-pointer shrink-0"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              {copied ? "Copied!" : "Copy URL"}
            </button>
          </div>
        </div>

        {/* Agent Config Tabs */}
        <div className="space-y-3 pt-2">
          <div className="flex gap-2 border-b border-zinc-800 pb-2">
            {(["claude", "cursor", "python"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition capitalize ${
                  activeTab === tab
                    ? "bg-brand/30 text-white border border-brand-border"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {tab === "claude"
                  ? "Claude Desktop"
                  : tab === "cursor"
                    ? "Cursor / VS Code"
                    : "Python SDK"}
              </button>
            ))}
          </div>

          {/* Active Config Code Box */}
          <div className="relative bg-black/80 rounded-xl p-4 border border-zinc-800 font-mono text-xs text-zinc-300">
            <pre className="overflow-x-auto">
              {activeTab === "claude" && claudeConfigToShow}
              {activeTab === "cursor" && `Type: SSE\nURL:  ${urlToShow}`}
              {activeTab === "python" &&
                `mcp_url = "${mcpUrl}"\n# Connect using: async with sse_client(mcp_url) as (read, write):`}
            </pre>
            <button
              onClick={() =>
                handleCopy(activeTab === "claude" ? claudeConfig : mcpUrl)
              }
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
              title="Copy snippet"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SetupPage;
