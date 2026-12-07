import React, { useState } from "react";
import type { StaticImageData } from "next/image";
import testImage from "./assets/testImage.png";
import {
  IconChevronDown,
  IconChevronRight,
  IconRobot,
} from "@tabler/icons-react";
import { Brain } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";

import TerminalBox from "./UI/TerminalBox";
import MediaBox from "./UI/MediaBox";
import GeneralToolBox from "./UI/GeneralToolBox";
import {
  GeneralToolType,
  MediaType,
  TerminalDataType,
  ThinkingDataType,
  WorkingOnDisplay,
} from "@/components/Types/AIMsgBoxTypes";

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
const InfoBoxTestData: GeneralToolType = {
  kind: "tool",
  summary: "Total 3 apps found ",
  toolName: "search",
};

const ThinkingBox = () => {
  return (
    <div className="flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-2">
      <Brain size={13} className="shrink-0 text-zinc-500" />

      <span className="font-mono text-[11px] text-zinc-400 animate-pulse">
        Thinking...
      </span>
    </div>
  );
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
              return <MediaBox key={`media-${index}`} data={item} />;
            case "think":
              return <ThinkingBox key={`think-${index}`} />;
            case "tool":
              return <GeneralToolBox key={`tool-${index}`} data={item} />;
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
