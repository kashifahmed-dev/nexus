"use client";

import { useState, isValidElement, type ReactNode } from "react";
import { IconCheck, IconCopy } from "@tabler/icons-react";

function extractText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return "";
}

function extractLanguage(node: ReactNode): string | null {
  if (!isValidElement<{ className?: string }>(node)) return null;
  const className = node.props.className || "";
  const match = className.match(/language-([\w+-]+)/);
  return match ? match[1] : null;
}

interface CodeBlockProps {
  children?: ReactNode;
}

export default function CodeBlock({ children }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const codeText = extractText(children).replace(/\n$/, "");
  const language = extractLanguage(children) || "text";

  const handleCopy = async () => {
    if (!codeText) return;
    await navigator.clipboard.writeText(codeText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-brand-glow/[0.09] bg-brand-base shadow-inner">
      <div className="flex items-center justify-between border-b border-brand-glow/[0.07] bg-brand-card/50 px-3.5 py-2">
        <span className="font-mono text-[10px] font-medium tracking-wider text-brand-glow/55 uppercase">
          {language}
        </span>

        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="Copy code"
          className="inline-flex items-center gap-1.5 rounded-md border border-transparent px-2 py-0.5 text-[11px] font-medium text-brand-glow/55 transition hover:border-brand-border/50 hover:bg-brand-overlay/70 hover:text-brand-glow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand cursor-pointer"
        >
          {copied ? (
            <>
              <IconCheck size={12} className="text-status-online" />
              <span className="text-status-online">Copied</span>
            </>
          ) : (
            <>
              <IconCopy size={12} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <pre className="!my-0 !overflow-x-auto !rounded-none !border-0 !bg-transparent !p-4 text-[13px] leading-6">
        {children}
      </pre>
    </div>
  );
}
