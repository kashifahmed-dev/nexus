import { IconRobot } from "@tabler/icons-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import type { AIMsgBoxProps } from "@/components/Types/AIMsgBoxTypes";
import ActivityPanel from "./Activity/ActivityPanel";

const AIMsgBox = ({ textMsg, isAborted, isWorking, steps, workSeconds }: AIMsgBoxProps) => (
  <div className="m-3 flex w-full min-w-0 max-w-3xl flex-col gap-3">
    <ActivityPanel steps={steps} isWorking={isWorking} workSeconds={workSeconds} />
    {(textMsg || isAborted) && <div className="flex min-w-0 flex-col items-start justify-center gap-3 rounded p-2">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brand-border bg-brand/20 text-brand-glow">
        <IconRobot size={19} />
      </div>
      <div className="prose prose-invert prose-sm mt-0.5 min-w-0 max-w-none flex-1 overflow-x-auto pr-4 text-xl prose-headings:text-white prose-h1:text-lg prose-h2:text-base prose-p:text-zinc-200 prose-a:text-brand-glow hover:prose-a:text-brand-hover prose-code:before:content-none prose-code:after:content-none [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-white/10 [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:text-zinc-100 prose-pre:rounded-xl prose-pre:border prose-pre:border-white/10 prose-pre:bg-[#0d1117] prose-blockquote:border-l-brand prose-blockquote:text-zinc-300 prose-blockquote:not-italic prose-blockquote:before:content-none prose-blockquote:after:content-none [&_ul.contains-task-list]:list-none [&_ul.contains-task-list]:pl-1">
        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>{String(textMsg)}</ReactMarkdown>
      </div>
    </div>}
  </div>
);
export default AIMsgBox;
