export const DEFAULT_TOOLS = [
  {
    id: "terminal",
    label: "Terminal Execution",
    description: "Run PowerShell commands on this PC",
    risk: "high",
  },
  {
    id: "capture_screen",
    label: "Screen Capture",
    description: "Take desktop screenshots for visual context",
    risk: "medium",
  },
  {
    id: "launch_app",
    label: "Launch Applications",
    description: "Open installed desktop apps or files",
    risk: "medium",
  },
  {
    id: "search",
    label: "File & Folder Search",
    description: "Search files across user directories",
    risk: "low",
  },
  {
    id: "search_app",
    label: "App Discovery",
    description: "Find installed executables on the machine",
    risk: "low",
  },
  {
    id: "system_info",
    label: "System Info",
    description: "Read CPU, RAM, GPU, and OS specifications",
    risk: "low",
  },
  {
    id: "tasks",
    label: "Background Tasks",
    description: "List, inspect, send input, or kill running tasks",
    risk: "medium",
  },
] as const;

export const buildAllowedToolsMap = (
  disabledTools?: string[],
): Record<string, boolean> => {
  const disabledSet = new Set(disabledTools || []);
  return Object.fromEntries(
    DEFAULT_TOOLS.map((t) => [t.id, !disabledSet.has(t.id)]),
  );
};
