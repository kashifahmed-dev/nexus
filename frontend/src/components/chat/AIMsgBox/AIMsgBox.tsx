"use client";

import { useState } from "react";
import { IconCheck, IconCopy, IconRobot } from "@tabler/icons-react";
import "highlight.js/styles/github-dark.css";
import type { Components } from "react-markdown";
import type { AIMsgBoxProps } from "@/components/Types/AIMsgBoxTypes";
import FadeIn from "@/components/ui/FadeIn";
import ActivityPanel from "./Activity/ActivityPanel";
import CodeBlock from "./UI/CodeBlock";
import TypingMarkdown from "./UI/TypingMarkdown";

const markdownComponents: Components = {
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
  code: ({ className, children, ...props }) => {
    const isBlock = Boolean(className?.includes("language-"));
    return (
      <code
        {...props}
        className={[
          isBlock
            ? "font-mono text-[13px] leading-6 before:content-none after:content-none"
            : "rounded-md border border-brand-glow/[0.07] bg-brand-glow/[0.07] px-1.5 py-0.5 font-mono text-[0.9em] text-sky-100 before:content-none after:content-none",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {children}
      </code>
    );
  },
  a: ({ children, ...props }) => (
    <a
      {...props}
      className="font-medium text-brand-glow/80 decoration-sky-300/40 underline-offset-4 transition-colors hover:text-sky-200 hover:decoration-sky-200"
    >
      {children}
    </a>
  ),
  table: ({ children, ...props }) => (
    <div className="my-4 w-full overflow-x-auto rounded-xl border border-brand-glow/[0.09]">
      <table {...props} className="!my-0 w-full border-collapse text-sm">
        {children}
      </table>
    </div>
  ),
  th: ({ children, ...props }) => (
    <th
      {...props}
      className="border-b border-brand-glow/10 bg-brand-glow/[0.045] px-3 py-2.5 text-left font-semibold text-brand-glow/95"
    >
      {children}
    </th>
  ),
  td: ({ children, ...props }) => (
    <td
      {...props}
      className="border-b border-brand-glow/[0.06] px-3 py-2.5 align-top text-brand-glow/75 last:border-b-0"
    >
      {children}
    </td>
  ),
};

const AIMsgBox = ({
  textMsg,
  isAborted,
  isWorking,
  steps,
  workSeconds,
  animateTyping = false,
}: AIMsgBoxProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!textMsg) return;
    await navigator.clipboard.writeText(String(textMsg));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <FadeIn y={8} className="my-5 flex w-full min-w-0 max-w-4xl flex-col gap-4">
      <ActivityPanel
        steps={steps}
        isWorking={isWorking}
        workSeconds={workSeconds}
      />
      {(textMsg || isAborted) && (
        <article className="group flex min-w-0 items-start gap-3.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand-glow/15 bg-brand-glow/[0.07] text-brand-glow/80">
            <IconRobot size={17} stroke={1.8} />
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold tracking-[0.16em] text-brand-glow/65 uppercase">
                  Nexus
                </span>
                {isAborted && (
                  <span className="rounded-full border border-status-sudo/20 bg-status-sudo/[0.07] px-2 py-0.5 text-[10px] font-medium text-status-sudo">
                    Stopped
                  </span>
                )}
              </div>

              {textMsg && (
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  aria-label="Copy response"
                  title={copied ? "Copied" : "Copy response"}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-transparent px-2 text-[11px] text-brand-glow/40 opacity-0 transition hover:border-brand-border/50 hover:bg-brand-card/70 hover:text-brand-glow group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand cursor-pointer"
                >
                  {copied ? (
                    <>
                      <IconCheck size={13} className="text-status-online" />
                      <span className="text-status-online">Copied</span>
                    </>
                  ) : (
                    <>
                      <IconCopy size={13} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              )}
            </div>
            {textMsg ? (
              <TypingMarkdown
                text={String(textMsg)}
                animate={animateTyping}
                components={markdownComponents}
                className="prose prose-invert max-w-none break-words text-[15px] leading-7 text-brand-glow/75
                  prose-headings:mb-3 prose-headings:mt-6 prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-brand-glow/95
                  prose-h1:text-2xl prose-h2:text-xl prose-h3:text-base
                  prose-p:my-3 prose-p:leading-7 prose-p:text-brand-glow/75
                  prose-strong:font-semibold prose-strong:text-brand-glow/95 prose-em:text-brand-glow/90
                  prose-ul:my-3 prose-ol:my-3 prose-li:my-1.5 prose-li:marker:text-brand-glow/50
                  prose-hr:my-6 prose-hr:border-brand-glow/10
                  prose-blockquote:my-4 prose-blockquote:border-l-2 prose-blockquote:border-sky-400/50 prose-blockquote:bg-brand-glow/[0.025] prose-blockquote:px-4 prose-blockquote:py-1 prose-blockquote:text-brand-glow/75 prose-blockquote:not-italic
                  prose-img:my-4 prose-img:rounded-xl prose-img:border prose-img:border-brand-glow/10
                  [&_ul.contains-task-list]:list-none [&_ul.contains-task-list]:pl-1"
              />
            ) : (
              <p className="text-sm text-brand-glow/50">
                Response stopped before any text was generated.
              </p>
            )}
          </div>
        </article>
      )}
    </FadeIn>
  );
};

export default AIMsgBox;
