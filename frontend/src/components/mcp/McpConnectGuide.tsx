"use client";

import { useState } from "react";
import {
  IconCheck,
  IconCopy,
  IconWorld,
  IconCode,
  IconTerminal2,
  IconPlugConnected,
} from "@tabler/icons-react";

type ClientTab = "web" | "ide" | "opencode" | "other";

interface McpConnectGuideProps {
  oauthUrl: string;
}

const TABS: { id: ClientTab; label: string; icon: typeof IconWorld }[] = [
  { id: "web", label: "Web Apps", icon: IconWorld },
  { id: "ide", label: "Antigravity / IDE", icon: IconCode },
  { id: "opencode", label: "OpenCode", icon: IconTerminal2 },
  { id: "other", label: "Other / CLI", icon: IconPlugConnected },
];

export default function McpConnectGuide({ oauthUrl }: McpConnectGuideProps) {
  const [activeTab, setActiveTab] = useState<ClientTab>("web");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const ideSnippet = JSON.stringify(
    {
      mcpServers: {
        nexus: {
          url: oauthUrl,
        },
      },
    },
    null,
    2,
  );

  const opencodeSnippet = JSON.stringify(
    {
      $schema: "https://opencode.ai/config.json",
      mcp: {
        servers: {
          nexus: {
            type: "remote",
            url: oauthUrl,
            enabled: true,
          },
        },
      },
    },
    null,
    2,
  );

  const opencodeAuthCmd = "opencode mcp auth nexus";

  const agentSetupPrompt = `Add the Nexus MCP server using the remote OAuth endpoint ${oauthUrl} (no token in the URL). After configuring it, trigger OAuth sign-in and call list_devices to verify my PC is connected.`;

  const copySnippet = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div className="space-y-3 border-t border-brand-border/25 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-glow/60">
          How to connect
        </span>
        <span className="text-[11px] text-brand-glow/50">
          1. Paste URL &rarr; 2. Approve in browser &rarr; 3. Done
        </span>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-all duration-150 cursor-pointer ${
                isActive
                  ? "border-brand/50 bg-brand/15 text-brand-glow"
                  : "border-brand-border/25 bg-brand-base/40 text-brand-glow/60 hover:border-brand-border/50 hover:text-brand-glow/90"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" stroke={1.8} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="rounded-xl border border-brand-border/25 bg-brand-base/60 p-3.5 text-xs text-brand-glow/80">
        {activeTab === "web" && (
          <ol className="list-inside list-decimal space-y-1.5 leading-relaxed">
            <li>
              Open <span className="font-semibold text-brand-glow">Gemini</span>,{" "}
              <span className="font-semibold text-brand-glow">ChatGPT</span>, or{" "}
              <span className="font-semibold text-brand-glow">Claude</span>{" "}
              &rarr; <span className="font-mono text-[11px]">Connectors / MCP</span>.
            </li>
            <li>
              Choose <span className="font-semibold text-brand-glow">Add custom MCP</span>{" "}
              and paste the OAuth URL above.
            </li>
            <li>
              Sign in to Nexus when prompted and click{" "}
              <span className="font-semibold text-brand-glow">Allow</span>.
            </li>
          </ol>
        )}

        {activeTab === "ide" && (
          <div className="space-y-2.5">
            <p className="leading-relaxed text-brand-glow/70">
              Add this to your MCP config (Antigravity{" "}
              <span className="font-mono text-[11px]">mcp_config.json</span>,
              Cursor, or VS Code), then reload — your browser will open to
              approve access.
            </p>
            <CodeBlock
              code={ideSnippet}
              copyKey="ide"
              copiedKey={copiedKey}
              onCopy={copySnippet}
            />
          </div>
        )}

        {activeTab === "opencode" && (
          <div className="space-y-2.5">
            <p className="leading-relaxed text-brand-glow/70">
              Add Nexus to{" "}
              <span className="font-mono text-[11px]">opencode.json</span>{" "}
              (global:{" "}
              <span className="font-mono text-[11px]">
                ~/.config/opencode/opencode.json
              </span>
              ):
            </p>
            <CodeBlock
              code={opencodeSnippet}
              copyKey="opencode-json"
              copiedKey={copiedKey}
              onCopy={copySnippet}
            />
            <p className="pt-1 leading-relaxed text-brand-glow/70">
              Then run this command to complete OAuth in your browser:
            </p>
            <CodeBlock
              code={opencodeAuthCmd}
              copyKey="opencode-cmd"
              copiedKey={copiedKey}
              onCopy={copySnippet}
            />
            <p className="text-[11px] text-brand-glow/50">
              On legacy OpenCode v1.x, place{" "}
              <span className="font-mono">&quot;nexus&quot;</span> directly
              under <span className="font-mono">&quot;mcp&quot;</span> without{" "}
              <span className="font-mono">&quot;servers&quot;</span>.
            </p>
          </div>
        )}

        {activeTab === "other" && (
          <p className="leading-relaxed text-brand-glow/75">
            Add the URL above as a{" "}
            <span className="font-semibold text-brand-glow">
              Streamable HTTP / Remote MCP
            </span>{" "}
            server with OAuth enabled. For headless scripts or clients without a
            browser, use the{" "}
            <span className="font-semibold text-brand-glow">
              Static Token Endpoint
            </span>{" "}
            card below instead.
          </p>
        )}
      </div>

      {/* Copyable prompt for AI agents */}
      <div className="space-y-2 pt-1">
        <span className="block text-[11px] font-medium text-brand-glow/60">
          Or ask your agent to set it up for you
        </span>
        <CodeBlock
          code={agentSetupPrompt}
          copyKey="agent-prompt"
          copiedKey={copiedKey}
          onCopy={copySnippet}
          wrap
        />
      </div>
    </div>
  );
}

interface CodeBlockProps {
  code: string;
  copyKey: string;
  copiedKey: string | null;
  onCopy: (text: string, key: string) => void;
  wrap?: boolean;
}

function CodeBlock({
  code,
  copyKey,
  copiedKey,
  onCopy,
  wrap = false,
}: CodeBlockProps) {
  const isCopied = copiedKey === copyKey;
  return (
    <div className="relative">
      <pre
        className={`rounded-lg border border-brand-border/30 bg-brand-base/90 p-3 pr-16 font-mono text-[11px] leading-relaxed text-brand-glow ${
          wrap ? "whitespace-pre-wrap break-words" : "overflow-x-auto"
        }`}
      >
        <code>{code}</code>
      </pre>
      <button
        type="button"
        onClick={() => onCopy(code, copyKey)}
        aria-label="Copy snippet"
        className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md border border-brand-border/40 bg-brand-surface/90 px-2 py-1 text-[10px] font-medium text-brand-glow/80 transition-all hover:border-brand/50 hover:text-brand-glow cursor-pointer"
      >
        {isCopied ? (
          <>
            <IconCheck className="h-3 w-3 text-brand-hover" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <IconCopy className="h-3 w-3" />
            <span>Copy</span>
          </>
        )}
      </button>
    </div>
  );
}
