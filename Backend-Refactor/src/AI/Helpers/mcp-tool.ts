import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod/v4";
import { WebSocketService } from "../../services/websocket/websocket.main.service.js";

type McpContentBlock =
  | { type: "text"; text: string }
  | { type: "image"; data: string; mimeType: string };

type McpToolResult = {
  content: McpContentBlock[];
  isError?: boolean;
};

type McpContext = {
  userId: string;
};

export interface McpToolDefinition {
  name: string;
  description: string;
  inputSchema: z.ZodType;
  handler: (args: any, ctx: McpContext) => Promise<McpToolResult>;
}

const errorResult = (message: string): McpToolResult => ({
  content: [{ type: "text", text: message }],
  isError: true,
});

const resolveDeviceId = async (
  userId: string,
  deviceId?: string,
): Promise<string | null> => {
  if (deviceId) return deviceId;
  const devices = await WebSocketService.GetDevices(userId);
  return devices.find((d) => d.online)?.id ?? null;
};

const formatMcpResponse = (
  res: any,
  fallbackMessage = "Done.",
): McpToolResult => {
  if (!res || typeof res !== "object") {
    return {
      content: [{ type: "text", text: String(res || fallbackMessage) }],
    };
  }

  const { imageBase64, cmd: _cmd, ...rest } = res;
  if (!rest.msg && !rest.terminalOutput && fallbackMessage) {
    rest.msg = fallbackMessage;
  }

  const content: McpContentBlock[] = [
    { type: "text", text: JSON.stringify(rest, null, 2) },
  ];

  if (imageBase64) {
    const cleanBase64 = String(imageBase64).replace(
      /^data:image\/[a-zA-Z0-9.+]+;base64,/,
      "",
    );
    content.push({ type: "text", text: cleanBase64 }); // FOr LLMs who don't able to get image data type example: Gemini Web
    content.push({
      type: "image",
      data: cleanBase64,
      mimeType: "image/png",
    });
  }

  const isSuccess =
    rest.isSuccess !== undefined
      ? Boolean(rest.isSuccess)
      : rest.success !== undefined
        ? Boolean(rest.success)
        : true;
  const hasFailedExitCode =
    rest.exitCode !== undefined &&
    rest.exitCode !== null &&
    rest.exitCode !== 0;

  return {
    content,
    isError: !isSuccess || hasFailedExitCode,
  };
};

const runDeviceCmd = async (
  userId: string,
  deviceId: string | undefined,
  cmd: Record<string, any>,
  fallbackMessage?: string,
): Promise<McpToolResult> => {
  const targetId = await resolveDeviceId(userId, deviceId);
  if (!targetId) {
    return errorResult(
      "No online device found. Call 'list_devices' to check paired devices.",
    );
  }

  try {
    const res = await WebSocketService.sendCmdRequest(userId, targetId, cmd);
    return formatMcpResponse(res, fallbackMessage);
  } catch (err: any) {
    return errorResult(err?.message || "Command execution failed.");
  }
};

export const MCPTOOLS: Record<string, McpToolDefinition> = {
  terminal: {
    name: "terminal",
    description:
      "Run a PowerShell command on the user's Windows PC. Supports optional 'goal' for long-running tasks.",
    inputSchema: z.object({
      command: z.string().describe("PowerShell command to execute"),
      goal: z
        .string()
        .optional()
        .describe("Short goal description if the command runs in background"),
      deviceId: z
        .string()
        .optional()
        .describe("Target device ID (optional; defaults to online device)"),
    }),
    handler: async ({ command, goal, deviceId }, { userId }) =>
      runDeviceCmd(userId, deviceId, {
        action: "terminal",
        command,
        ...(goal ? { task_goal: goal, goal } : {}),
      }),
  },

  capture_screen: {
    name: "capture_screen",
    description:
      "Capture a live screenshot of the user's desktop and return it directly as an image.",
    inputSchema: z.object({
      deviceId: z
        .string()
        .optional()
        .describe("Target device ID (optional; defaults to online device)"),
    }),
    handler: async ({ deviceId }, { userId }) =>
      runDeviceCmd(
        userId,
        deviceId,
        { action: "capture_screen" },
        "Screenshot captured.",
      ),
  },

  launch_app: {
    name: "launch_app",
    description:
      "Launch an installed desktop application or open a file with its default program.",
    inputSchema: z.object({
      application: z
        .string()
        .describe("Application executable, name, or file path"),
      args: z.string().optional().describe("Optional launch arguments"),
      deviceId: z.string().optional(),
    }),
    handler: async ({ application, args, deviceId }, { userId }) =>
      runDeviceCmd(
        userId,
        deviceId,
        {
          action: "launch_app",
          param: { application, arguments: args || "" },
        },
        `Application '${application}' launched.`,
      ),
  },

  search: {
    name: "search",
    description:
      "Search for files or folders on the user's PC without full recursive drive scans.",
    inputSchema: z.object({
      expected_name: z.string().describe("File or folder name to search for"),
      path: z
        .string()
        .optional()
        .describe("Optional directory path to scope the search"),
      deviceId: z.string().optional(),
    }),
    handler: async ({ expected_name, path, deviceId }, { userId }) =>
      runDeviceCmd(
        userId,
        deviceId,
        {
          action: "search",
          param: { expected_name, path: path || "" },
        },
        "No files found.",
      ),
  },

  search_app: {
    name: "search_app",
    description:
      "Search for installed applications or executables on the user's PC.",
    inputSchema: z.object({
      name: z.string().describe("Application name to search for"),
      extension: z.string().optional().describe("Optional file extension"),
      deviceId: z.string().optional(),
    }),
    handler: async ({ name, extension, deviceId }, { userId }) =>
      runDeviceCmd(
        userId,
        deviceId,
        {
          action: "search_app",
          param: { name, extension: extension || "" },
        },
        `No apps found matching '${name}'.`,
      ),
  },

  system_info: {
    name: "system_info",
    description:
      "Retrieve CPU, RAM, GPU, OS, and disk specifications from the user's PC.",
    inputSchema: z.object({
      deviceId: z.string().optional(),
    }),
    handler: async ({ deviceId }, { userId }) =>
      runDeviceCmd(userId, deviceId, { action: "system_info" }),
  },

  task_list: {
    name: "task_list",
    description:
      "List active running background terminal tasks and recently finished processes on the PC.",
    inputSchema: z.object({
      deviceId: z.string().optional(),
    }),
    handler: async ({ deviceId }, { userId }) =>
      runDeviceCmd(
        userId,
        deviceId,
        { action: "task_list" },
        "No running tasks.",
      ),
  },

  task_peek: {
    name: "task_peek",
    description:
      "Read recent output logs of a running or finished background task.",
    inputSchema: z.object({
      taskId: z.string().describe("Background task ID"),
      lastLines: z
        .number()
        .optional()
        .describe("Number of trailing lines to read (default 50)"),
      deviceId: z.string().optional(),
    }),
    handler: async ({ taskId, lastLines = 50, deviceId }, { userId }) =>
      runDeviceCmd(userId, deviceId, {
        action: "task_peek",
        param: { taskId, last_lines: lastLines },
      }),
  },

  task_input: {
    name: "task_input",
    description:
      "Send interactive keyboard input (stdin) to a running background task.",
    inputSchema: z.object({
      taskId: z.string().describe("Background task ID"),
      inputText: z.string().describe("Text/input to send to stdin"),
      deviceId: z.string().optional(),
    }),
    handler: async ({ taskId, inputText, deviceId }, { userId }) =>
      runDeviceCmd(
        userId,
        deviceId,
        {
          action: "task_input",
          param: { taskId, input: inputText },
        },
        `Input sent to task '${taskId}'.`,
      ),
  },

  task_kill: {
    name: "task_kill",
    description: "Terminate a running background task by its taskId.",
    inputSchema: z.object({
      taskId: z.string().describe("Background task ID to terminate"),
      deviceId: z.string().optional(),
    }),
    handler: async ({ taskId, deviceId }, { userId }) =>
      runDeviceCmd(
        userId,
        deviceId,
        {
          action: "task_kill",
          taskId,
          param: { taskId },
        },
        `Killed task '${taskId}'.`,
      ),
  },
};

export function registerMCPTools(server: McpServer, userId: string) {
  server.registerTool(
    "list_devices",
    {
      description:
        "List all registered devices for this account with online, lock, and service status.",
      inputSchema: z.object({}),
    },
    async () => {
      const devices = await WebSocketService.GetDevices(userId);
      return {
        content: [{ type: "text", text: JSON.stringify(devices, null, 2) }],
      };
    },
  );

  for (const tool of Object.values(MCPTOOLS)) {
    server.registerTool(
      tool.name,
      {
        description: tool.description,
        inputSchema: tool.inputSchema as any,
      },
      async (args: any) => tool.handler(args, { userId }),
    );
  }
}
