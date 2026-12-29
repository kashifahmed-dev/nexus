import { ToolSchema, ToolContext } from "../Types/main.types.js";
import { WebSocketService } from "../../services/websocket/websocket.main.service.js";

type WriteMode = "Create" | "Overwrite" | "Append";

interface WriteFileItem {
  filePath: string;
  mode: WriteMode;
  content: string;
}

interface TextEditItem {
  targetString: string;
  replaceString: string;
  replaceAll?: boolean;
}

interface EditFileItem {
  filePath: string;
  edits: TextEditItem[];
}

const OFFLINE_ERROR = "Error: No target device selected or device is offline.";

const readFileCall = async (args: any, ctx?: ToolContext) => {
  if (!ctx?.userId || !ctx?.deviceId) return OFFLINE_ERROR;

  const filePath = args?.filePath || args?.path || "";
  if (!filePath) return "Error: filePath is required.";

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "read_file",
    param: {
      filePath,
      fileType: args?.fileType,
      startLine: args?.startLine ?? 1,
      endLine: args?.endLine ?? 200,
    },
  });

  if (res?.isSuccess === false) {
    return res?.terminalError || res?.msg || `Failed to read '${filePath}'.`;
  }
  return res?.terminalOutput || res?.msg || `Read '${filePath}'.`;
};

const writeFileCall = async (args: any, ctx?: ToolContext) => {
  if (!ctx?.userId || !ctx?.deviceId) return OFFLINE_ERROR;

  const rawFiles: WriteFileItem[] = Array.isArray(args?.files)
    ? args.files
    : args?.filePath
      ? [
          {
            filePath: args.filePath,
            mode: args.mode || "Create",
            content: args.content ?? "",
          },
        ]
      : [];

  if (rawFiles.length === 0) {
    return "Error: files array (or filePath + mode + content) is required.";
  }

  const files = rawFiles.map((f) => ({
    filePath: f.filePath,
    mode: f.mode,
    content: f.content ?? "",
  }));

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "write_file",
    param: { files },
  });

  return (
    res?.terminalOutput ||
    res?.terminalError ||
    res?.msg ||
    "No response from device."
  );
};

const editFileCall = async (args: any, ctx?: ToolContext) => {
  if (!ctx?.userId || !ctx?.deviceId) return OFFLINE_ERROR;

  const rawFiles: EditFileItem[] = Array.isArray(args?.files)
    ? args.files
    : args?.filePath && Array.isArray(args?.edits)
      ? [{ filePath: args.filePath, edits: args.edits }]
      : [];

  if (rawFiles.length === 0) {
    return "Error: files array (or filePath + edits) is required.";
  }

  const files = rawFiles.map((f) => ({
    filePath: f.filePath,
    mode: "Replace" as const,
    edits: (f.edits ?? []).map((e) => ({
      targetString: e.targetString,
      replaceString: e.replaceString ?? "",
      replaceAll: Boolean(e.replaceAll),
    })),
  }));

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "write_file",
    param: { files },
  });

  return (
    res?.terminalOutput ||
    res?.terminalError ||
    res?.msg ||
    "No response from device."
  );
};

export const read_file: ToolSchema = {
  name: "read_file",
  description:
    "Reads a text file from the user's PC with line numbers and optional startLine/endLine pagination.",
  params:
    "{filePath: string, fileType?: string, startLine?: number, endLine?: number}",
  example:
    '{ "filePath": "D:\\\\project\\\\app.ts", "startLine": 1, "endLine": 100 }',
  showInUI: true,
  inputSchema: {
    type: "object",
    properties: {
      filePath: { type: "string", description: "Path to the file to read." },
      fileType: { type: "string", description: "Optional file type label." },
      startLine: {
        type: "integer",
        description: "1-based start line (default 1).",
      },
      endLine: {
        type: "integer",
        description: "1-based end line (default 200).",
      },
    },
    required: ["filePath"],
  },
  callFunc: (args: any, ctx?: ToolContext) => readFileCall(args, ctx),
};

export const write_file: ToolSchema = {
  name: "write_file",
  description:
    "Creates new files, overwrites existing files, or appends content on the user's PC. Supports batching multiple files in one call. Prefer edit_file for targeted changes to existing files.",
  params:
    '{files: Array<{filePath: string, mode: "Create" | "Overwrite" | "Append", content: string}>}',
  example:
    '{ "files": [{ "filePath": "D:\\\\project\\\\hello.ts", "mode": "Create", "content": "export const hi = 1;\\n" }] }',
  showInUI: true,
  inputSchema: {
    type: "object",
    properties: {
      files: {
        type: "array",
        description: "One or more files to create, overwrite, or append to.",
        items: {
          type: "object",
          properties: {
            filePath: { type: "string" },
            mode: { type: "string", enum: ["Create", "Overwrite", "Append"] },
            content: { type: "string" },
          },
          required: ["filePath", "mode", "content"],
        },
      },
    },
    required: ["files"],
  },
  callFunc: (args: any, ctx?: ToolContext) => writeFileCall(args, ctx),
};

export const edit_file: ToolSchema = {
  name: "edit_file",
  description:
    "Applies exact, atomic text replacements to one or more existing files on the user's PC. All edits in a file are validated against the original contents before writing; if any edit fails or overlaps, nothing is written.",
  params:
    "{files: Array<{filePath: string, edits: Array<{targetString: string, replaceString: string, replaceAll?: boolean}>}>}",
  example:
    '{ "files": [{ "filePath": "D:\\\\project\\\\app.ts", "edits": [{ "targetString": "const port = 3000;", "replaceString": "const port = 8080;" }] }] }',
  showInUI: true,
  inputSchema: {
    type: "object",
    properties: {
      files: {
        type: "array",
        description: "One or more existing files to edit atomically.",
        items: {
          type: "object",
          properties: {
            filePath: { type: "string" },
            edits: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  targetString: { type: "string" },
                  replaceString: { type: "string" },
                  replaceAll: { type: "boolean", default: false },
                },
                required: ["targetString", "replaceString"],
              },
            },
          },
          required: ["filePath", "edits"],
        },
      },
    },
    required: ["files"],
  },
  callFunc: (args: any, ctx?: ToolContext) => editFileCall(args, ctx),
};

const grepSearchCall = async (args: any, ctx?: ToolContext) => {
  if (!ctx?.userId || !ctx?.deviceId) return OFFLINE_ERROR;
  if (!args?.path || !args?.query) return "Error: path and query are required.";

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "grep_search",
    param: {
      path: args.path,
      query: args.query,
      isRegex: Boolean(args.isRegex),
      caseSensitive: Boolean(args.caseSensitive),
      maxResults: args.maxResults ?? 50,
      extensions: args.extensions,
    },
  });

  if (res?.isSuccess === false) {
    return res?.terminalError || res?.msg || "grep_search failed.";
  }
  return res?.terminalOutput || res?.msg || "No matches found.";
};

export const grep_search: ToolSchema = {
  name: "grep_search",
  description:
    "Searches for text or regex inside a file or folder (skips node_modules, .git, bin, obj, dist, and binary files). Returns filePath:lineNumber | lineText.",
  params:
    "{path: string, query: string, isRegex?: boolean, caseSensitive?: boolean, maxResults?: number, extensions?: string[]}",
  example: '{ "path": "D:\\\\project\\\\src", "query": "PORT", "extensions": [".ts"] }',
  showInUI: true,
  inputSchema: {
    type: "object",
    properties: {
      path: { type: "string", description: "File or folder path to search." },
      query: { type: "string", description: "Text or regex pattern to match." },
      isRegex: { type: "boolean", default: false },
      caseSensitive: { type: "boolean", default: false },
      maxResults: { type: "integer", default: 50 },
      extensions: { type: "array", items: { type: "string" } },
    },
    required: ["path", "query"],
  },
  callFunc: (args: any, ctx?: ToolContext) => grepSearchCall(args, ctx),
};
