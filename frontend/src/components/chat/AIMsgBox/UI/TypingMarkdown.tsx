"use client";

import { useEffect, useMemo, useState } from "react";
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
  /** Average milliseconds between typing ticks (lower = faster). */
  typingSpeed?: number;
}

const toGraphemes = (value: string): string[] => {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return Array.from(
      new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value),
      (part) => part.segment,
    );
  }
  return Array.from(value);
};

/**
 * Renders markdown with a React-Bits-style TextType reveal (grapheme-safe slicing,
 * smooth bar cursor, variable crisp cadence) for newly finalized AI responses.
 * Historical messages pass `animate={false}` and render instantly.
 */
export default function TypingMarkdown({
  text,
  animate = false,
  components,
  className,
  typingSpeed = 10,
}: TypingMarkdownProps) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = Boolean(
    animate && !prefersReducedMotion && text.length > 0,
  );
  const chars = useMemo(() => toGraphemes(text), [text]);

  const [visibleCount, setVisibleCount] = useState(() =>
    shouldAnimate ? 0 : chars.length,
  );
  const [prevKey, setPrevKey] = useState(`${shouldAnimate}:${text}`);

  const currentKey = `${shouldAnimate}:${text}`;
  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    setVisibleCount(shouldAnimate ? 0 : chars.length);
  }

  useEffect(() => {
    if (!shouldAnimate) return;
    if (visibleCount >= chars.length) return;

    // Keep short answers crisp and long answers brisk (never sluggish)
    const step = Math.max(2, Math.ceil(chars.length / 95));
    const jitter = Math.floor(Math.random() * 4);
    const timer = window.setTimeout(() => {
      setVisibleCount((prev) => Math.min(chars.length, prev + step));
    }, typingSpeed + jitter);

    return () => window.clearTimeout(timer);
  }, [shouldAnimate, chars.length, visibleCount, typingSpeed]);

  const isTyping = shouldAnimate && visibleCount < chars.length;
  const displayed = isTyping ? chars.slice(0, visibleCount).join("") : text;

  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={components}
      >
        {displayed}
      </ReactMarkdown>
    </div>
  );
}
