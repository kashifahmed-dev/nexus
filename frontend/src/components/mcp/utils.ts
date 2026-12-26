import type { ClientTab } from "./types";

export function formatRemaining(expiresAt: number | null, now: number): string {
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

function maskToken(token: string): string {
  return token ? `${token.slice(0, 5)}...${token.slice(-5)}` : "";
}

export function buildMcpSnippets(
  backendBase: string,
  token: string,
  activeTab: ClientTab,
) {
  const maskedToken = maskToken(token);
  const toCopyUrl = `${backendBase}/mcp?token=${token}`;
  const displayUrl = token
    ? `${backendBase}/mcp?token=${maskedToken}`
    : `${backendBase}/mcp?token=...`;

  const toCopyConfig = JSON.stringify(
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

  const displayConfig = JSON.stringify(
    activeTab === "cursor"
      ? {
          mcpServers: {
            nexus: {
              url: `${backendBase}/mcp`,
              headers: {
                Authorization: `Bearer ${maskedToken}`,
              },
            },
          },
        }
      : {
          mcpServers: {
            nexus: {
              url: displayUrl,
            },
          },
        },
    null,
    2,
  );

  const toCopyPrompt = `Add the Nexus MCP server to your MCP configuration using Streamable HTTP with this endpoint URL:\n${toCopyUrl}\n\nAfter adding it, verify the connection by listing the available Nexus tools and running a quick read-only test call (such as checking connected devices). Confirm the setup once complete.`;
  const displayPrompt = `Add the Nexus MCP server to your MCP configuration using Streamable HTTP with this endpoint URL:\n${displayUrl}\n\nAfter adding it, verify the connection by listing the available Nexus tools and running a quick read-only test call (such as checking connected devices). Confirm the setup once complete.`;

  return {
    toCopyUrl,
    displayUrl,
    toCopyConfig,
    displayConfig,
    toCopyPrompt,
    displayPrompt,
  };
}
