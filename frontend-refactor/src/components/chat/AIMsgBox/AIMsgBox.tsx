import React, { useState } from "react";
import type { StaticImageData } from "next/image";
import testImage from "./assets/testImage.png";
import {
  IconChevronDown,
  IconChevronRight,
  IconRobot,
} from "@tabler/icons-react";
import {
  Terminal as TerminalIcon,
  Copy,
  Check,
  ImageIcon,
  Info,
  Wrench,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import Image from "next/image";

type TerminalDataType = {
  kind: "terminal";
  command: string;
  output?: string;
  exitCode?: number;
  truncated?: boolean;
};
type SourcesType = {
  kind: "sources";
  query?: string;
  items: Array<{
    title: string;
    url: string;
    snippet?: string;
  }>;
};
type MediaType = {
  kind: "media";
  imageUrl: string | StaticImageData;
  caption?: string;
};
type ThinkingDataType = {
  kind: "think";
};
type InfoDataType = {
  kind: "info";
  summary: string;
  details?: Record<string, string | number | boolean>;
};
export type WorkingOnDisplay =
  | ThinkingDataType
  | TerminalDataType
  | SourcesType
  | MediaType
  | InfoDataType;

const Test_TerminalData: TerminalDataType = {
  kind: "terminal",
  command: "npx tsc --noEmit",
  output: "TypeScript compilation completed successfully.",
  exitCode: 0,
};

const ImageBoxTestData: MediaType = {
  imageUrl: testImage.src,
  kind: "media",
  caption: "screenshot of the pc",
};
const ThinkingTestData: ThinkingDataType = {
  kind: "think",
};
const InfoBoxTestData: InfoDataType = {
  kind: "info",
  summary: "Total 3 apps found ",
};
const TerminalBox = ({ data }: { data: TerminalDataType }) => {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const isOk = data.exitCode === 0;

  const copyOutput = async () => {
    try {
      await navigator.clipboard.writeText(
        `${data.command}\n${data.output ?? ""}`,
      );

      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      console.error("Unable to copy terminal output");
    }
  };

  return (
    <div className="w-full min-w-0">
      {/* Command Row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="group flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-2 text-left transition-colors hover:bg-white/[0.035]"
      >
        <TerminalIcon size={13} className="shrink-0 text-zinc-500" />

        <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-zinc-400 group-hover:text-zinc-200">
          {data.command}
        </span>

        <span
          className={`shrink-0 text-[10px] ${
            isOk ? "text-emerald-500/80" : "text-red-400"
          }`}
        >
          {data.exitCode === undefined
            ? "Running"
            : isOk
              ? "Exited 0"
              : `Exited ${data.exitCode}`}
        </span>

        {expanded ? (
          <IconChevronDown size={13} className="shrink-0 text-zinc-500" />
        ) : (
          <IconChevronRight size={13} className="shrink-0 text-zinc-500" />
        )}
      </button>

      {/* Inline Terminal Output */}
      {expanded && (
        <div className="ml-5 mt-1 mb-2 min-w-0 py-1 px-3 rounded-2xl bg-gray-600/10 ">
          <div className="flex items-center justify-between py-1">
            <span className="text-[12px] font-medium uppercase tracking-wider text-zinc-600">
              Output
            </span>

            <button
              onClick={copyOutput}
              className="flex items-center gap-1 text-[10px] text-zinc-500 transition-colors hover:text-zinc-200"
            >
              {copied ? (
                <>
                  <Check size={11} />
                  Copied
                </>
              ) : (
                <>
                  <Copy size={11} />
                  Copy
                </>
              )}
            </button>
          </div>

          <pre className="border-t border-white/8 mt-2 py-3 max-h-80 overflow-auto whitespace-pre-wrap wrap-break-word font-mono text-[11px] leading-[1.8] text-zinc-400">
            {data.output || "No output returned."}
          </pre>

          {data.truncated && (
            <p className="mt-1 text-[10px] text-amber-500">Output truncated</p>
          )}
        </div>
      )}
    </div>
  );
};

const ImageBox = ({ data }: { data: MediaType }) => {
  const [expanded, setExpanded] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [showFullImage, setShowFullImage] = useState(false);

  return (
    <div className="w-full min-w-0">
      {/* Image Activity Row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="group flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-2 text-left transition-colors hover:bg-white/[0.035]"
      >
        <ImageIcon size={13} className="shrink-0 text-zinc-500" />

        <span className="min-w-0 flex-1 truncate text-[11px] text-zinc-400 group-hover:text-zinc-200">
          {data.caption || "Generated image"}
        </span>

        {expanded ? (
          <IconChevronDown size={13} className="shrink-0 text-zinc-500" />
        ) : (
          <IconChevronRight size={13} className="shrink-0 text-zinc-500" />
        )}
      </button>

      {/* Expanded Image Content */}
      {expanded && (
        <div className="ml-5 mb-2 mt-1 min-w-0">
          <button
            onClick={() => setShowFullImage(true)}
            className="group relative block w-full max-w-120 overflow-hidden rounded-lg border border-white/8 bg-black/20 text-left transition-colors hover:border-white/16"
          >
            <Image
              src={data.imageUrl}
              alt={data.caption || "Nexus media preview"}
              width={800}
              height={600}
              onLoad={() => setLoaded(true)}
              className={`block h-auto max-h-100 w-full object-contain transition-opacity duration-300 ${
                loaded ? "opacity-100" : "opacity-0"
              }`}
            />

            {!loaded && (
              <div className="flex h-48 items-center justify-center">
                <span className="text-xs text-zinc-500">
                  Loading preview...
                </span>
              </div>
            )}

            <div className="absolute right-2 top-2 rounded-md bg-black/60 py-2 px-3 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
              <span className="text-xl text-white">↗</span>
            </div>
          </button>
        </div>
      )}

      {/* Fullscreen Image */}
      {showFullImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm sm:p-8"
          onClick={() => setShowFullImage(false)}
        >
          <Image
            src={data.imageUrl}
            alt={data.caption || "Expanded preview"}
            width={1600}
            height={1200}
            className="h-auto w-auto max-h-[90vh] max-w-[95vw] rounded-lg object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

const InfoBox = ({ data }: { data: InfoDataType }) => {
  const [expanded, setExpanded] = useState(false);
  const entries = data.details ? Object.entries(data.details) : [];
  const hasDetails = entries.length > 0;

  return (
    <div className="w-full min-w-0">
      <button
        type="button"
        onClick={() => hasDetails && setExpanded(!expanded)}
        className={`group flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-2 text-left transition-colors ${
          hasDetails
            ? "hover:bg-white/[0.035] cursor-pointer"
            : "cursor-default"
        }`}
      >
        <Wrench size={13} className="shrink-0 text-zinc-500" />

        <span className="min-w-0 flex-1 truncate text-[11px] text-zinc-400 group-hover:text-zinc-200">
          {data.summary}
        </span>

        {hasDetails &&
          (expanded ? (
            <IconChevronDown size={13} className="shrink-0 text-zinc-500" />
          ) : (
            <IconChevronRight size={13} className="shrink-0 text-zinc-500" />
          ))}
      </button>

      {expanded && hasDetails && (
        <div className="ml-5 mb-2 mt-1 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {entries.map(([key, value]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-2 rounded bg-black/25 px-2.5 py-1.5 text-[11px]"
              >
                <span className="text-zinc-500 truncate">{key}</span>
                <span className="font-mono text-zinc-300 truncate">
                  {String(value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
const ThinkingBox = ({ data }: { data: ThinkingDataType }) => {
  return <div></div>;
};

const data: WorkingOnDisplay[] = [
  Test_TerminalData,
  ImageBoxTestData,
  ThinkingTestData,
  InfoBoxTestData,
];

const WorkedWrapper = ({ children }: { children: React.ReactNode }) => {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="w-full min-w-0 max-w-200 mx-3">
      {/* Activity Heading */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="mb-1 flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-300"
      >
        <span>Worked for 1m</span>

        {expanded ? (
          <IconChevronDown size={12} />
        ) : (
          <IconChevronRight size={12} />
        )}
      </button>

      {/* Activity Content */}
      {expanded && (
        <div className="ml-3 min-w-0 border-l border-white/6 pl-2">
          {children}
        </div>
      )}
    </div>
  );
};

const WorkedDropDownMenu = ({ data }: { data: WorkingOnDisplay[] }) => {
  return (
    <WorkedWrapper>
      <div className="flex min-w-0 flex-col gap-1">
        {data.map((item, index) => {
          switch (item.kind) {
            case "terminal":
              return <TerminalBox key={`terminal-${index}`} data={item} />;

            case "media":
              return <ImageBox key={`media-${index}`} data={item} />;
            case "think":
              return <ThinkingBox key={`think-${index}`} data={item} />;
            case "info":
              return <InfoBox data={item} />;
            default:
              return null;
          }
        })}
      </div>
    </WorkedWrapper>
  );
};

const AIMsgBox = ({ textMsg }: { textMsg: string }) => {
  return (
    <div className="flex w-full min-w-0 max-w-3xl m-3 flex-col gap-3">
      {/* Execution Timeline */}
      <WorkedDropDownMenu data={data} />

      {/* AI Response */}
      <div className="flex flex-col justify-center items-start min-w-0 gap-3 rounded p-2">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brand-border bg-brand/20 text-brand-glow">
          <IconRobot size={19} />
        </div>

        <div className="pr-4 prose prose-invert prose-sm max-w-none min-w-0 flex-1 overflow-x-auto prose-headings:text-white prose-h1:text-lg prose-h2:text-base prose-p:text-zinc-200 prose-a:text-brand-glow hover:prose-a:text-brand-hover prose-code:before:content-none prose-code:after:content-none [&_:not(pre)>code]:bg-white/10 [&_:not(pre)>code]:text-zinc-100 [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:rounded prose-pre:bg-[#0d1117] prose-pre:border prose-pre:border-white/10 prose-pre:rounded-xl prose-blockquote:border-l-brand prose-blockquote:text-zinc-300 prose-blockquote:not-italic prose-blockquote:before:content-none prose-blockquote:after:content-none [&_ul.contains-task-list]:list-none [&_ul.contains-task-list]:pl-1">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
          >
            {String(textMsg)}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
};

export default AIMsgBox;
