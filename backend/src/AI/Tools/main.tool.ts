import { ToolName, ToolSchema } from "../Types/main.types.js";
import { display_content } from "./capture_screen.tool.js";
import { launch_app } from "./launch_app.tool.js";
import { search } from "./search.tool.js";
import { terminal } from "./terminal.tool.js";
import { search_app } from "./search_app.tool.js";
import { system_info } from "./system_info.tool.js";
import { task_list } from "./Tasks/task_list.tool.js";
import { task_log } from "./Tasks/task_log.tool.js";
import { task_kill } from "./Tasks/task_kill.tool.js";
import { task_input } from "./Tasks/task_input.tool.js";
import { read_file, write_file, edit_file, grep_search } from "./file.tools.js";
/**
 * All active tools registered in the system.
 */
export const allTools: Record<ToolName, ToolSchema> = {
  terminal,
  search,
  launch_app,
  display_content,
  search_app,
  system_info,
  task_list,
  task_log,
  task_kill,
  task_input,
  read_file,
  write_file,
  edit_file,
  grep_search,
};
const TOOL_NAMES = Object.keys(allTools);
export const ValidTools = new Set([
  ...TOOL_NAMES.filter((t) => !t.includes("task")).map((t) =>
    t === "display_content" ? "capture_screen" : t,
  ),
  "tasks",
]);
/**
 * Returns prompt-ready ToolSchema array.
 */
export function getTools(allowedNames?: string[]): ToolSchema[] {
  const tools = Object.values(allTools);
  if (!allowedNames || allowedNames.length === 0) {
    return tools;
  }
  return tools.filter((t) => allowedNames.includes(t.name));
}
export function getEnabledTools(
  Tools: ToolSchema[],
  disabledTools?: string[],
): ToolSchema[] {
  if (!disabledTools?.length) return Tools;
  const disabled = new Set(disabledTools);
  return Tools.filter((t) => {
    const permKey =
      t.name === "display_content"
        ? "capture_screen"
        : t.name.startsWith("task_")
          ? "tasks"
          : t.name;
    return !disabled.has(permKey);
  });
}
