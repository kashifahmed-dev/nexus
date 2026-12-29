"use client";

import type { ReactNode } from "react";
import {
  IconApps,
  IconBrain,
  IconCpu,
  IconFilePencil,
  IconFilePlus,
  IconFileSearch,
  IconFileText,
  IconKeyboard,
  IconListCheck,
  IconPhoto,
  IconPlayerStop,
  IconRocket,
  IconTerminal2,
  IconTool,
  IconWorldSearch,
} from "@tabler/icons-react";

export type ToolMetaEntry = {
  label: string;
  icon: ReactNode;
};

const iconProps = { size: 14, stroke: 1.8 } as const;

export const TOOL_META: Record<string, ToolMetaEntry> = {
  terminal: { label: "Shell", icon: <IconTerminal2 {...iconProps} /> },
  search: { label: "Search", icon: <IconWorldSearch {...iconProps} /> },
  launch_app: { label: "Launch", icon: <IconRocket {...iconProps} /> },
  display_content: { label: "Screen", icon: <IconPhoto {...iconProps} /> },
  capture_screen: { label: "Screen", icon: <IconPhoto {...iconProps} /> },
  search_app: { label: "Apps", icon: <IconApps {...iconProps} /> },
  system_info: { label: "System", icon: <IconCpu {...iconProps} /> },
  task_list: { label: "Tasks", icon: <IconListCheck {...iconProps} /> },
  task_log: { label: "Logs", icon: <IconFileText {...iconProps} /> },
  task_run: { label: "Run Task", icon: <IconRocket {...iconProps} /> },
  task_kill: { label: "Kill", icon: <IconPlayerStop {...iconProps} /> },
  task_input: { label: "Input", icon: <IconKeyboard {...iconProps} /> },
  read_file: { label: "Read File", icon: <IconFileText {...iconProps} /> },
  write_file: { label: "Write File", icon: <IconFilePlus {...iconProps} /> },
  edit_file: { label: "Edit File", icon: <IconFilePencil {...iconProps} /> },
  grep_search: { label: "Search Code", icon: <IconFileSearch {...iconProps} /> },
  think: { label: "Thought", icon: <IconBrain {...iconProps} /> },
  thought: { label: "Thought", icon: <IconBrain {...iconProps} /> },
};

export function getToolMetaByName(
  toolName?: string,
  kind?: "thought" | "terminal" | "screen" | "finalize" | "tool" | "media" | "sources" | "think",
): ToolMetaEntry {
  if (toolName && TOOL_META[toolName]) {
    return TOOL_META[toolName];
  }
  if (kind === "thought" || kind === "think") return TOOL_META.thought;
  if (kind === "terminal") return TOOL_META.terminal;
  if (kind === "screen" || kind === "media") return TOOL_META.display_content;
  if (kind === "sources") return TOOL_META.search;
  return {
    label: toolName
      ? toolName.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
      : "Tool",
    icon: <IconTool {...iconProps} />,
  };
}

export function formatToolName(name: string): string {
  return name.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}
