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
