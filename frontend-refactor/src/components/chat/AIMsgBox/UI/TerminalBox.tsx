import { TerminalDataType } from "@/components/Types/AIMsgBoxTypes";
import { IconChevronDown, IconChevronRight } from "@tabler/icons-react";
import { Check, Copy, TerminalIcon } from "lucide-react";
import { useState } from "react";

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
export default TerminalBox;
