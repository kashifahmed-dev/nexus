import { sanitizeTerminal } from "../Helpers/sanitizer.helper.js";
import { WorkingOnDisplay } from "../../stores/workingonStore.store.js";
import { ToolResult, ToolSchema } from "../Types/main.types.js";
import { display_content } from "./capture_screen.tool.js";
import { launch_app } from "./launch_app.tool.js";
import { search } from "./search.tool.js";
import { terminal } from "./terminal.tool.js";

/**
 * All active tools registered in the system.
 */
export const allTools: Record<string, ToolSchema> = {
  terminal,
  search,
  launch_app,
  display_content,
};

/**
 * Returns prompt-ready ToolSchema array.
 */
export const getTools = (allowedNames?: string[]): ToolSchema[] => {
  const tools = Object.values(allTools);
  if (!allowedNames || allowedNames.length === 0) {
    return tools;
  }
  return tools.filter((t) => allowedNames.includes(t.name));
};

/**
 * Converts any tool result into its matching typed WorkingOnDisplay card.
 */
export const formatToolForDisplay = (
  toolName: string,
  args: Record<string, any>,
  result: ToolResult,
): WorkingOnDisplay => {
  if (toolName === "terminal") {
    const sanitized = sanitizeTerminal(result.output, false);
    return {
      kind: "terminal",
      command: String(args.command || ""),
      output: sanitized.text,
      exitCode: result.success ? 0 : 1,
      truncated: sanitized.truncated,
    };
  }

  if (toolName === "capture_screen") {
    return {
      kind: "media",
      imageUrl: result.image || "",
      caption: String(args?.prompt || "Desktop screenshot"),
    };
  }

  // Universal card fallback for search, launch_app, and future tools
  return {
    kind: "info",
    summary: result.output || "Action executed",
    details: args,
  };
};
