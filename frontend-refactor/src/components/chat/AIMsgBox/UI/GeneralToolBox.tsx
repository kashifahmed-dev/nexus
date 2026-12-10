import { GeneralToolType } from "@/components/Types/AIMsgBoxTypes";
import { IconChevronDown, IconChevronRight } from "@tabler/icons-react";
import {
  Cpu,
  FileText,
  Keyboard,
  ListChecks,
  Rocket,
  Search,
  Square,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { TerminalOutPut } from "./TerminalBox";

const iconClass = "shrink-0 text-zinc-500";

const renderToolIcon = (toolName?: string) => {
  switch (toolName) {
    case "launch_app":
      return <Rocket size={13} className={iconClass} />;
    case "search":
    case "search_app":
      return <Search size={13} className={iconClass} />;
    case "system_info":
      return <Cpu size={13} className={iconClass} />;
    case "task_list":
      return <ListChecks size={13} className={iconClass} />;
    case "task_log":
      return <FileText size={13} className={iconClass} />;
    case "task_input":
      return <Keyboard size={13} className={iconClass} />;
    case "task_kill":
      return <Square size={13} className={iconClass} />;
    default:
      return <Wrench size={13} className={iconClass} />;
  }
};
const GeneralToolBox = ({ data }: { data: GeneralToolType }) => {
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
        {/* <Wrench size={13} className="shrink-0 text-zinc-500" /> */}
        {renderToolIcon(data.toolName)}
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

      {data.output && <TerminalOutPut data={data} />}
    </div>
  );
};

export default GeneralToolBox;
