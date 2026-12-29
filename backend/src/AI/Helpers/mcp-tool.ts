import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod/v4";
import { prisma } from "../../DB/connect.db.js";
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

type McpErrorCode =
  | "DEVICE_OFFLINE"
  | "DEVICE_LOCKED"
  | "SERVICE_DISABLED"
  | "TOOL_DISABLED"
  | "TIMEOUT"
  | "INVALID_INPUT"
  | "EXECUTION_FAILED";

const mapErrorCode = (message: string): McpErrorCode => {
  if (message.includes("DEVICE NOT FOUND") || message.includes("offline")) {
    return "DEVICE_OFFLINE";
  }
  if (message.includes("DEVICE LOCKED")) return "DEVICE_LOCKED";
  if (message.includes("SERVICE DISABLED")) return "SERVICE_DISABLED";
  if (message.includes("TOOL DISABLED")) return "TOOL_DISABLED";
  if (message.toLowerCase().includes("timeout")) return "TIMEOUT";
  return "EXECUTION_FAILED";
};

const errorResult = (
  message: string,
  code: McpErrorCode = mapErrorCode(message),
  durationMs?: number,
): McpToolResult => ({
  content: [
    {
      type: "text",
      text: JSON.stringify(
        {
          success: false,
          message,
          data: durationMs !== undefined ? { durationMs } : null,
          error: { code, message },
        },
        null,
        2,
      ),
    },
  ],
  isError: true,
});

const formatMcpResponse = (
  res: any,
  fallbackMessage = "Done.",
  durationMs?: number,
): McpToolResult => {
  if (!res || typeof res !== "object") {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              success: true,
              message: String(res || fallbackMessage),
              data: durationMs !== undefined ? { durationMs } : null,
              error: null,
            },
            null,
            2,
          ),
        },
      ],
    };
  }

  const { imageBase64, cmd: _cmd, ...rest } = res;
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
  const ok = isSuccess && !hasFailedExitCode;
  const message = rest.msg || rest.terminalError || fallbackMessage;

  const content: McpContentBlock[] = [
    {
      type: "text",
      text: JSON.stringify(
        {
          success: ok,
          message,
          data: {
            ...rest,
            ...(durationMs !== undefined ? { durationMs } : {}),
          },
          error: ok
            ? null
            : {
                code: "EXECUTION_FAILED",
                message: rest.terminalError || message,
              },
        },
        null,
        2,
      ),
    },
  ];

  if (imageBase64) {
    const cleanBase64 = String(imageBase64).replace(
      /^data:image\/[a-zA-Z0-9.+]+;base64,/,
      "",
    );
    content.push({
      type: "image",
      data: cleanBase64,
      mimeType: "image/png",
    });
  }

  return {
    content,
    isError: !ok,
  };
};

const runDeviceCmd = async (
  userId: string,
  deviceId: string,
  cmd: Record<string, any>,
  fallbackMessage?: string,
  onSuccess?: (res: any, targetId: string) => Promise<void>,
): Promise<McpToolResult> => {
  if (!deviceId) {
    return errorResult(
      "deviceId is required. Call 'list_devices' to get a deviceId.",
      "INVALID_INPUT",
    );
  }

  const startedAt = Date.now();
  try {
    const res = await WebSocketService.sendCmdRequest(userId, deviceId, cmd);
    if (onSuccess) {
      await onSuccess(res, deviceId);
    }
    return formatMcpResponse(res, fallbackMessage, Date.now() - startedAt);
  } catch (err: any) {
    return errorResult(
      err?.message || "Command execution failed.",
      undefined,
      Date.now() - startedAt,
    );
  }
};

export const MCPTOOLS: Record<string, McpToolDefinition> = {
  terminal: {
    name: "terminal",
    description:
      "Run a PowerShell command on the target Windows PC. Call list_devices first for deviceId. Commands running >5s auto-promote to a background taskId (pass 'goal' to label it, then use task_peek/task_input/task_kill). Returns { success, message, data: { terminalOutput, terminalError, exitCode, taskId?, durationMs }, error }.",
    inputSchema: z.object({
      command: z.string().describe("PowerShell command to execute"),
      goal: z
        .string()
        .optional()
        .describe(
          "Short goal description if the command runs in the background (e.g., 'Starting the Next.js dev server to preview the app').",
        ),
      deviceId: z.string().describe("Target device ID from list_devices"),
    }),
    handler: async ({ command, goal, deviceId }, { userId }) =>
      runDeviceCmd(userId, deviceId, {
        action: "terminal",
        command,
        ...(goal ? { taskGoal: goal } : {}),
      }),
  },

  capture_screen: {
    name: "capture_screen",
    description:
      "Capture a live screenshot of the target PC's primary monitor. Call list_devices first for deviceId. Returns { success, message, data: { imageId, durationMs }, error } plus an attached PNG image block. Cannot capture if the device is locked or offline.",
    inputSchema: z.object({
      deviceId: z.string().describe("Target device ID from list_devices"),
    }),
    handler: async ({ deviceId }, { userId }) =>
      runDeviceCmd(
        userId,
        deviceId,
        { action: "capture_screen" },
        "Screenshot captured.",
        async (res, targetId) => {
          if (res?.imageId && res?.imageBase64) {
            try {
              await prisma.image.create({
                data: {
                  imageId: res.imageId,
                  deviceId: targetId,
                  size: Buffer.byteLength(String(res.imageBase64), "base64"),
                },
              });
            } catch (dbErr) {
              console.warn(
                "[MCP capture_screen] Failed to save image row:",
                dbErr,
              );
            }
          }
        },
      ),
  },

  launch_app: {
    name: "launch_app",
    description:
      "Launch an installed desktop app or open a file with its default Windows program. Call list_devices first for deviceId (and search_app if unsure of the executable name). Returns { success, message, data: { isSuccess, durationMs }, error }.",
    inputSchema: z.object({
      application: z
        .string()
        .describe("Application executable, name, or file path"),
      args: z.string().optional().describe("Optional launch arguments"),
      deviceId: z.string().describe("Target device ID from list_devices"),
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
      "Search for files or folders by name on the target PC (shallow search, max 10 results — pass 'path' to scope it instead of scanning whole drives). Call list_devices first for deviceId. Returns { success, message, data: { terminalOutput, durationMs }, error }.",
    inputSchema: z.object({
      expected_name: z.string().describe("File or folder name to search for"),
      path: z
        .string()
        .optional()
        .describe("Optional directory path to scope the search"),
      deviceId: z.string().describe("Target device ID from list_devices"),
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
      "Find installed Windows applications or executables matching a name (up to 15 results). Call list_devices first for deviceId. Returns { success, message, data: { terminalOutput, durationMs }, error }.",
    inputSchema: z.object({
      name: z.string().describe("Application name to search for"),
      extension: z.string().optional().describe("Optional file extension"),
      deviceId: z.string().describe("Target device ID from list_devices"),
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
      "Read live hardware and OS specs (CPU, RAM, GPU, OS, disks) from the target PC. Call list_devices first for deviceId. Returns { success, message, data: { terminalOutput, durationMs }, error }.",
    inputSchema: z.object({
      deviceId: z.string().describe("Target device ID from list_devices"),
    }),
    handler: async ({ deviceId }, { userId }) =>
      runDeviceCmd(userId, deviceId, { action: "system_info" }),
  },

  task_list: {
    name: "task_list",
    description:
      "List active and recently finished background terminal tasks on the target PC. Call list_devices first for deviceId. Returns { success, message, data: { terminalOutput, durationMs }, error }.",
    inputSchema: z.object({
      deviceId: z.string().describe("Target device ID from list_devices"),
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
      "Read recent stdout/stderr log lines from a running or recently finished background task. Call list_devices first for deviceId and task_list for taskId. Returns { success, message, data: { terminalOutput, durationMs }, error }.",
    inputSchema: z.object({
      taskId: z.string().describe("Background task ID"),
      lastLines: z
        .number()
        .optional()
        .describe("Number of trailing lines to read (default 50)"),
      deviceId: z.string().describe("Target device ID from list_devices"),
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
      "Send interactive keyboard input (stdin) to a running background task. Call list_devices first for deviceId. Cannot send input to finished tasks. Returns { success, message, data: { durationMs }, error }.",
    inputSchema: z.object({
      taskId: z.string().describe("Background task ID"),
      inputText: z.string().describe("Text/input to send to stdin"),
      deviceId: z.string().describe("Target device ID from list_devices"),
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
    description:
      "Terminate a specific running background task by its taskId (never kills unrelated processes). Call list_devices first for deviceId. Returns { success, message, data: { durationMs }, error }.",
    inputSchema: z.object({
      taskId: z.string().describe("Background task ID to terminate"),
      deviceId: z.string().describe("Target device ID from list_devices"),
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

  read_file: {
    name: "read_file",
    description:
      "Read a text file from the target PC with line numbers and optional startLine/endLine pagination. Call list_devices first for deviceId. Returns { success, message, data: { terminalOutput, durationMs }, error }.",
    inputSchema: z.object({
      filePath: z.string().describe("Absolute path to the file to read"),
      fileType: z.string().optional().describe("Optional file type label"),
      startLine: z
        .number()
        .int()
        .optional()
        .describe("1-based start line (default 1)"),
      endLine: z
        .number()
        .int()
        .optional()
        .describe("1-based end line (default 200)"),
      deviceId: z.string().describe("Target device ID from list_devices"),
    }),
    handler: async (
      { filePath, fileType, startLine = 1, endLine = 200, deviceId },
      { userId },
    ) =>
      runDeviceCmd(userId, deviceId, {
        action: "read_file",
        param: { filePath, fileType, startLine, endLine },
      }),
  },

  write_file: {
    name: "write_file",
    description:
      "Create new files, overwrite existing files, or append content on the target PC. Supports batching multiple files in one call. Prefer edit_file for targeted edits. Call list_devices first for deviceId. Returns { success, message, data: { terminalOutput, durationMs }, error }.",
    inputSchema: z.object({
      files: z
        .array(
          z.object({
            filePath: z.string(),
            mode: z.enum(["Create", "Overwrite", "Append"]),
            content: z.string(),
          }),
        )
        .min(1)
        .describe("One or more files to create, overwrite, or append to"),
      deviceId: z.string().describe("Target device ID from list_devices"),
    }),
    handler: async ({ files, deviceId }, { userId }) =>
      runDeviceCmd(userId, deviceId, {
        action: "write_file",
        param: { files },
      }),
  },

  edit_file: {
    name: "edit_file",
    description:
      "Apply exact, atomic text replacements to one or more existing files on the target PC. All edits in a file are validated against original contents before writing; if any edit fails or overlaps, nothing is written. Call list_devices first for deviceId. Returns { success, message, data: { terminalOutput, durationMs }, error }.",
    inputSchema: z.object({
      files: z
        .array(
          z.object({
            filePath: z.string(),
            edits: z
              .array(
                z.object({
                  targetString: z.string(),
                  replaceString: z.string(),
                  replaceAll: z.boolean().optional(),
                }),
              )
              .min(1),
          }),
        )
        .min(1)
        .describe("One or more existing files to edit atomically"),
      deviceId: z.string().describe("Target device ID from list_devices"),
    }),
    handler: async ({ files, deviceId }, { userId }) =>
      runDeviceCmd(userId, deviceId, {
        action: "write_file",
        param: {
          files: files.map((f: any) => ({
            filePath: f.filePath,
            mode: "Replace",
            edits: f.edits.map((e: any) => ({
              targetString: e.targetString,
              replaceString: e.replaceString,
              replaceAll: Boolean(e.replaceAll),
            })),
          })),
        },
      }),
  },

  grep_search: {
    name: "grep_search",
    description:
      "Search for text or regex inside a file or folder on the target PC (skips node_modules, .git, bin, obj, dist, and binary files). Call list_devices first for deviceId. Returns { success, message, data: { terminalOutput, durationMs }, error }.",
    inputSchema: z.object({
      path: z.string().describe("File or folder path to search"),
      query: z.string().describe("Text or regex pattern to match"),
      isRegex: z
        .boolean()
        .optional()
        .describe("Treat query as regex (default false)"),
      caseSensitive: z
        .boolean()
        .optional()
        .describe("Case-sensitive match (default false)"),
      maxResults: z
        .number()
        .int()
        .optional()
        .describe("Max matches to return (default 50, max 200)"),
      extensions: z
        .array(z.string())
        .optional()
        .describe('Optional extension filter, e.g. [".ts", ".cs"]'),
      deviceId: z.string().describe("Target device ID from list_devices"),
    }),
    handler: async (
      {
        path,
        query,
        isRegex = false,
        caseSensitive = false,
        maxResults = 50,
        extensions,
        deviceId,
      },
      { userId },
    ) =>
      runDeviceCmd(userId, deviceId, {
        action: "grep_search",
        param: { path, query, isRegex, caseSensitive, maxResults, extensions },
      }),
  },
};

export function registerMCPTools(server: McpServer, userId: string) {
  server.registerTool(
    "list_devices",
    {
      description:
        "Always call this tool first before any device tool. Lists all paired PCs with id, online, isUnlocked, service, and disabledTools. If online is false, service is false, or isUnlocked is false (when hasPin is true), inform the user instead of calling execution tools. Returns { success, message, data: { devices, durationMs }, error }.",
      inputSchema: z.object({}),
    },
    async () => {
      const startedAt = Date.now();
      const devices = await WebSocketService.GetDevices(userId);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: true,
                message: `Found ${devices.length} device(s).`,
                data: { devices, durationMs: Date.now() - startedAt },
                error: null,
              },
              null,
              2,
            ),
          },
        ],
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
