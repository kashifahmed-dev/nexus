import {
  GeneralToolType,
  TerminalDataType,
} from "@/components/Types/AIMsgBoxTypes";
import { IconChevronDown, IconChevronRight } from "@tabler/icons-react";
import { Check, Copy, TerminalIcon } from "lucide-react";
import { useMemo, useState } from "react";

const formatValue = (value: unknown): string => {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

export const TerminalOutPut = ({
  data,
}: {
  data: TerminalDataType | GeneralToolType;
}) => {
  const [copied, setCopied] = useState(false);

  const parsedArray = useMemo<unknown[] | null>(() => {
    if (typeof data.output !== "string") return null;
    try {
      const parsed = JSON.parse(data.output);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }, [data.output]);

  const copyOutput = async () => {
    try {
      const formattedOutput = parsedArray
        ? JSON.stringify(parsedArray, null, 2)
        : (data.output ?? "");

      await navigator.clipboard.writeText(
        `${data.command}\n${formattedOutput}`,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      console.error("Unable to copy terminal output");
    }
  };

  return (
    <div className="mt-2 mb-1 w-fit max-w-full min-w-0 rounded-lg bg-brand-glow/[0.035] px-3 py-2">
      <div className="flex items-center justify-between gap-6">
        <span className="text-[10px] font-medium uppercase tracking-wider text-brand-glow/50">
          Output
        </span>

        <button
          onClick={copyOutput}
          className="flex items-center gap-1 text-[10px] text-brand-glow/50 transition-colors hover:text-brand-glow/90"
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

      <div className="mt-2 max-h-80 overflow-auto border-t border-brand-glow/[0.07] pt-2 font-mono text-[11px] leading-relaxed text-brand-glow/65">
        {parsedArray ? (
          parsedArray.length === 0 ? (
            <span className="text-brand-glow/50">[] (Empty array)</span>
          ) : (
            <ul className="space-y-1">
              {parsedArray.map((item, index) => {
                const isPlainObject =
                  typeof item === "object" &&
                  item !== null &&
                  !Array.isArray(item);

                return (
                  <li
                    key={index}
                    className="rounded-md bg-brand-glow/[0.025] px-2 py-1"
                  >
                    {isPlainObject ? (
                      <div className="flex flex-col gap-0.5">
                        {Object.entries(item as Record<string, unknown>)
                          .filter(([, val]) => val !== undefined)
                          .map(([key, val]) => {
                            const isDiffBlock =
                              key === "diff" &&
                              typeof val === "string" &&
                              val.includes("\n");

                            if (isDiffBlock) {
                              return (
                                <div key={key} className="mt-1 min-w-0">
                                  <span className="text-brand-glow/50">
                                    {key}:
                                  </span>
                                  <pre className="mt-1 overflow-x-auto rounded bg-brand-glow/[0.03] px-2 py-1.5 font-mono text-[11px] leading-relaxed">
                                    {val
                                      .replace(/\r\n/g, "\n")
                                      .split("\n")
                                      .map((line, idx) => {
                                        const colorClass =
                                          line.startsWith("+++") ||
                                          line.startsWith("---")
                                            ? "text-brand-glow/45"
                                            : line.startsWith("+")
                                              ? "text-status-online/90"
                                              : line.startsWith("-")
                                                ? "text-status-offline/90"
                                                : "text-brand-glow/70";
                                        return (
                                          <div
                                            key={idx}
                                            className={`whitespace-pre ${colorClass}`}
                                          >
                                            {line || " "}
                                          </div>
                                        );
                                      })}
                                  </pre>
                                </div>
                              );
                            }

                            const formatted = formatValue(val);
                            return (
                              <div
                                key={key}
                                className="flex items-baseline gap-2 min-w-0"
                              >
                                <span className="shrink-0 text-brand-glow/50">
                                  {key}:
                                </span>
                                <span className="break-all whitespace-pre-wrap text-brand-glow/90">
                                  {formatted}
                                </span>
                              </div>
                            );
                          })}
                      </div>
                    ) : (
                      <span className="break-all text-brand-glow/90">
                        {formatValue(item)}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )
        ) : (
          <pre className="whitespace-pre-wrap wrap-break-word">
            {data.output || "No output"}
          </pre>
        )}
      </div>

      {data.truncated && (
        <p className="mt-1 text-[10px] text-status-sudo">Output truncated</p>
      )}
    </div>
  );
};

const TerminalBox = ({ data }: { data: TerminalDataType }) => {
  const [expanded, setExpanded] = useState(false);

  const isOk = data.exitCode === 0;

  return (
    <div className="w-full min-w-0">
      {/* Command Row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="group flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-2 text-left transition-colors hover:bg-brand-glow/[0.035]"
      >
        <TerminalIcon size={13} className="shrink-0 text-brand-glow/50" />

        <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-brand-glow/65 group-hover:text-brand-glow/90">
          {data.command}
        </span>

        <span
          className={`shrink-0 text-[10px] ${
            isOk ? "text-status-online/80" : "text-status-offline"
          }`}
        >
          {data.exitCode === undefined
            ? "Running"
            : isOk
              ? "Exited 0"
              : `Exited ${data.exitCode}`}
        </span>

        {expanded ? (
          <IconChevronDown size={13} className="shrink-0 text-brand-glow/50" />
        ) : (
          <IconChevronRight size={13} className="shrink-0 text-brand-glow/50" />
        )}
      </button>

      {/* Inline Terminal Output */}
      {expanded && <TerminalOutPut data={data} />}
    </div>
  );
};
export default TerminalBox;
