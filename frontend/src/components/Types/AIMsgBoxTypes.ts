import { WorkingOnStep } from "@/store/types/chatStore.types";

export type TerminalDataType = {
  kind: "terminal";
  command: string;
  output?: string;
  exitCode?: number;
  truncated?: boolean;

  toolName?: string; // e.g. "launch_app", "search", "system_info", or future MCP tools
  summary?: string; // 1-line heading in row
  details?: Record<string, string | number | boolean>; // input args
};
export type GeneralToolType = {
  kind: "tool";
  command?: string;
  output?: string;
  exitCode?: number;
  truncated?: boolean;

  toolName?: string; // e.g. "launch_app", "search", "system_info", or future MCP tools
  summary?: string; // 1-line heading in row
  details?: Record<string, string | number | boolean>; // input args
};
export type SourcesType = {
  kind: "sources";
  query?: string;
  items: Array<{
    title: string;
    url: string;
    snippet?: string;
  }>;
};
export type MediaType = {
  kind: "media";
  imageId?: string;
  deviceId?: string;
  caption?: string;
  summary?: string;
  isDeleted?: boolean;
};
export type ThinkingDataType = {
  kind: "think";
};
export type toolNames =
  | "launch_app"
  | "search"
  | "search_app"
  | "system_info"
  | "task_list"
  | "task_log"
  | "task_input"
  | "task_kill"
  | "read_file"
  | "write_file"
  | "edit_file"
  | "grep_search";
export type WorkingOnDisplay =
  | ThinkingDataType
  | TerminalDataType
  | SourcesType
  | MediaType
  | GeneralToolType;

export type AIMsgBoxProps = {
  textMsg: string;
  steps?: WorkingOnStep[];
  workSeconds?: number;
  isWorking?: boolean;
  isAborted?: boolean;
  animateTyping?: boolean;
};
