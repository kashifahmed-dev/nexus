import { WorkingOnDisplay } from "../../stores/workingonStore.store.js";
import { ToolResult } from "../Types/main.types.js";

/**
 *
 * ### Sanitize or truncate the terminalText (output or error) to Store in DB
 *
 * Still needs to update the logic (current sample logic defined)
 */
export const sanitizeTerminal = (
  terminalText: string,
  forAI: boolean = false,
): { text: string; truncated: boolean } => {
  const maxLines = forAI ? 80 : 30;
  const maxChars = forAI ? 8000 : 2000;

  const clean = (terminalText || "").replace(/\r/g, "").trim();
  const lines = clean.split("\n");

  let truncated = false;
  let result = clean;

  if (lines.length > maxLines) {
    const head = lines.slice(0, forAI ? 15 : 8);
    const tail = lines.slice(-(maxLines - head.length));
    result = [
      ...head,
      `\n... [${lines.length - maxLines} lines truncated] ...\n`,
      ...tail,
    ].join("\n");
    truncated = true;
  }

  if (result.length > maxChars) {
    // End/tail output
    result = `... [truncated] ...\n${result.slice(-maxChars)}`;
    truncated = true;
  }

  return { text: result, truncated };
};
/**
 * Converts any tool result into its matching typed WorkingOnDisplay card.
 */

export function formatToolForDisplay(
  toolName: string,
  args: Record<string, any>,
  result: ToolResult,
): WorkingOnDisplay {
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

  if (toolName === "capture_screen" || toolName === "display_content") {
    return {
      kind: "media",
      imageId: result.imageId,
      deviceId: result.deviceId,
      caption: String(args?.prompt || "Desktop screenshot"),
      summary: result.output,
    };
  }

  // Universal card fallback for search, launch_app, and future tools
  return {
    kind: "tool",
    toolName,
    summary: result.output || "Action executed",
    details: args,
  };
}
