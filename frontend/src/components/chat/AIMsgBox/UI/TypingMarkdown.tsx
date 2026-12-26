"use client";

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import type { Components } from "react-markdown";
import { useReducedMotion } from "motion/react";

interface TypingMarkdownProps {
  text: string;
  animate?: boolean;
  components: Components;
  className?: string;
}

/**
 * Renders markdown with a smooth typing reveal for newly generated AI responses.
 * Older/historical messages pass `animate={false}` and render immediately.
 */
export default function TypingMarkdown({
  text,
  animate = false,
  components,
  className,
}: TypingMarkdownProps) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = Boolean(animate && !prefersReducedMotion && text.length > 0);

  const [visibleLength, setVisibleLength] = useState(() =>
    shouldAnimate ? 0 : text.length,
  );
  const [prevText, setPrevText] = useState(text);

  if (text !== prevText) {
    setPrevText(text);
    setVisibleLength(shouldAnimate ? Math.min(visibleLength, text.length) : text.length);
  }

  useEffect(() => {
    if (!shouldAnimate) return;
    if (visibleLength >= text.length) return;

    // Scale chunk size so short answers feel crisp (~0.6s) and long ones finish in ~4s
    const charsPerFrame = Math.max(2, Math.ceil(text.length / 180));
    const timer = window.setTimeout(() => {
      setVisibleLength((prev) => Math.min(text.length, prev + charsPerFrame));
    }, 18);

    return () => window.clearTimeout(timer);
  }, [shouldAnimate, text, visibleLength]);

  const isTyping = shouldAnimate && visibleLength < text.length;
  const displayed = isTyping ? text.slice(0, visibleLength) : text;

  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={components}
      >
        {displayed}
      </ReactMarkdown>
      {isTyping && (
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-brand-glow/80 align-baseline"
        />
      )}
    </div>
  );
}
