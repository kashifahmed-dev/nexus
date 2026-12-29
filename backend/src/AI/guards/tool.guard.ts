// backend/AI/instructions/tool.guard.ts
// Sits between the model's tool call and the device. This is the security layer the
// prompt cannot provide. It is a heuristic, not a sandbox, so keep these protections too:
//   - the companion agent should not run elevated unless needed
//   - the named pipe / WebSocket must be restricted to the current user and the paired account
//   - every decision and every executed command gets logged with a request ID

export type Risk =
  | "read"
  | "change"
  | "external"
  | "execute"
  | "destructive"
  | "blocked";

export type GuardDecision = {
  risk: Risk;
  allowed: boolean; // false = never run, even with approval
  requiresApproval: boolean; // true = ask the user first
  reason: string;
};

// Never run, regardless of approval.
const HARD_BLOCK: RegExp[] = [
  /\bFormat-Volume\b/i,
  /\bformat\s+[a-z]:/i,
  /\bdiskpart\b/i,
  /\bClear-Disk\b/i,
  /\bbcdedit\b/i,
  /\bSet-MpPreference\b.*Disable/i,
  /\breg(\.exe)?\s+delete\s+HK(LM|EY_LOCAL_MACHINE)/i,
];

// Destructive: removes or wipes data, or shuts the machine down.
const DESTRUCTIVE: RegExp[] = [
  /\bRemove-Item\b/i,
  /\b(rm|del|erase|rd|rmdir)\b/i,
  /\bClear-RecycleBin\b/i,
  /\bRemove-ItemProperty\b/i,
  /\breg(\.exe)?\s+delete\b/i,
  /\b(shutdown|Restart-Computer|Stop-Computer)\b/i,
  /\b(winget\s+uninstall|Uninstall-Package)\b/i,
];

// Execute: runs code that could be anything.
const EXECUTE: RegExp[] = [
  /\b(Invoke-Expression|iex)\b/i,
  /-EncodedCommand\b|-enc\s/i,
  /\bStart-Process\b.*\.(ps1|bat|cmd|vbs|js)\b/i,
];

// External: fetches data from the network.
const EXTERNAL: RegExp[] = [
  /\b(Invoke-WebRequest|Invoke-RestMethod|iwr|irm|Start-BitsTransfer)\b/i,
  /\b(curl|wget)(\.exe)?\b/i,
];

// Change: modifies state (files, processes, settings, packages).
const CHANGE: RegExp[] = [
  /\b(Set|New|Add|Copy|Move|Rename|Stop|Start|Out|Install|Enable|Disable)-[A-Za-z]+\b/i,
  /(^|[^-])>>?\s*\S/, // redirection writes a file (ignores "->" and "=>")
  /\bnet\s+(user|localgroup)\b/i,
  /\bpowercfg\b/i,
  /\bsc(\.exe)?\s+(config|stop|start|delete)\b/i,
  /\b(npm|pnpm|yarn)\s+(install|i|add)\b/i,
  /\bpip\s+install\b/i,
  /\bwinget\s+install\b/i,
];

const RISK_ORDER: Risk[] = [
  "read",
  "change",
  "external",
  "execute",
  "destructive",
  "blocked",
];

const matchesAny = (patterns: RegExp[], text: string) =>
  patterns.some((p) => p.test(text));

// Split a command line into segments so each part is judged on its own.
const splitSegments = (command: string): string[] =>
  command
    .split(/;|&&|\|\||\||\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

const classifySegment = (segment: string): Risk => {
  if (matchesAny(HARD_BLOCK, segment)) return "blocked";
  if (matchesAny(DESTRUCTIVE, segment)) return "destructive";
  if (matchesAny(EXECUTE, segment)) return "execute";
  if (matchesAny(EXTERNAL, segment)) return "external";
  if (matchesAny(CHANGE, segment)) return "change";
  return "read";
};

export const classifyCommand = (command: string): GuardDecision => {
  // Judge the full string too, so a dangerous pattern cannot hide between segments.
  const segments = [command, ...splitSegments(command)];
  let worst: Risk = "read";
  for (const seg of segments) {
    const r = classifySegment(seg);
    if (RISK_ORDER.indexOf(r) > RISK_ORDER.indexOf(worst)) worst = r;
  }
  const allowed = worst !== "blocked";
  return {
    risk: worst,
    allowed,
    requiresApproval: allowed && worst !== "read",
    reason:
      worst === "blocked"
        ? "This command is blocked by policy."
        : worst === "read"
          ? "Read-only command."
          : `Classified as ${worst}.`,
  };
};

// Tools other than run_command. Approval is required where the action can lose data,
// reach a third party, or expose private content.
export const toolApproval: Record<
  string,
  { risk: Risk; requiresApproval: boolean }
> = {
  search_app: { risk: "read", requiresApproval: false },
  search: { risk: "read", requiresApproval: false },
  launch_app: { risk: "change", requiresApproval: false },
  open_url: { risk: "external", requiresApproval: false },
  close_app: { risk: "destructive", requiresApproval: true }, // unsaved work can be lost
  search_files: { risk: "read", requiresApproval: false },
  memory_read: { risk: "read", requiresApproval: false },
  memory_write: { risk: "change", requiresApproval: false },
  memory_delete: { risk: "change", requiresApproval: true },
  capture_screen: { risk: "read", requiresApproval: false },
  display_content: { risk: "read", requiresApproval: false },
  system_info: { risk: "read", requiresApproval: false },
  read_file: { risk: "read", requiresApproval: false },
  write_file: { risk: "change", requiresApproval: true },
  edit_file: { risk: "change", requiresApproval: true },
  grep_search: { risk: "read", requiresApproval: false },
  task_list: { risk: "read", requiresApproval: false },
  task_log: { risk: "read", requiresApproval: false },
  task_kill: { risk: "change", requiresApproval: false },
  task_input: { risk: "change", requiresApproval: false },
  ask_user: { risk: "read", requiresApproval: false },
};

// Format a tool result for the model. Output is always marked as data, truncated,
// and stripped of anything that could close the wrapper early.
const MAX_LINES = 80;
const MAX_CHARS = 8000;
const FILE_TOOL_MAX_LINES = 800;
const FILE_TOOL_MAX_CHARS = 46080;
const FILE_TOOLS = new Set(["read_file", "write_file", "edit_file", "grep_search"]);

export const formatToolResult = (
  toolName: string,
  status: "ok" | "error" | "denied_by_user" | "blocked" | "timeout",
  body: string,
): string => {
  const isFileTool = FILE_TOOLS.has(toolName);
  const maxLines = isFileTool ? FILE_TOOL_MAX_LINES : MAX_LINES;
  const maxChars = isFileTool ? FILE_TOOL_MAX_CHARS : MAX_CHARS;

  const lines = (body || "").replace(/\r/g, "").split("\n");

  let text = isFileTool
    ? lines.slice(0, maxLines).join("\n")
    : lines.slice(-maxLines).join("\n");

  if (text.length > maxChars) {
    text = isFileTool ? text.slice(0, maxChars) : text.slice(-maxChars);
  }

  text = text.replace(/<\/?tool_result[^>]*>/gi, "[tag removed]");

  const truncated = lines.length > maxLines || (body || "").length > maxChars;

  return `<tool_result name="${toolName}" status="${status}"${truncated ? ' truncated="true"' : ""}>\n${text}\n</tool_result>`;
};

// Short label for the UI status line, derived from the tool name.
export const statusLabel = (toolName: string): string => {
  const labels: Record<string, string> = {
    run_command: "Running command",
    terminal: "Running command",
    search_app: "Searching for app",
    search: "Searching files",
    launch_app: "Opening app",
    close_app: "Closing app",
    open_url: "Opening web page",
    search_files: "Searching files",
    memory_read: "Checking memory",
    memory_write: "Saving to memory",
    memory_delete: "Removing from memory",
    capture_screen: "Looking at screen",
    display_content: "Analyzing screen",
    system_info: "Reading system info",
    read_file: "Reading file",
    write_file: "Writing file",
    edit_file: "Editing file",
    grep_search: "Searching code",
    task_list: "Checking active tasks",
    task_log: "Reading task logs",
    task_kill: "Terminating task",
    task_input: "Sending task input",
    ask_user: "Waiting for you",
  };
  return labels[toolName] ?? "Working";
};
