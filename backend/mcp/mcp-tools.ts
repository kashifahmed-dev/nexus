import { z } from "zod";
import { commandParser } from "../AI/Parsers.js";
import { CommandParserResponseType } from "../AI/Types/ParserTypes.js";
import { UserModel } from "../db/schema/user-schema.js";
import { WebSocketService } from "../services/websocket/websocket.main.service.js";

export type McpToolContent =
  | { type: "text"; text: string }
  | { type: "image"; data: string; mimeType: string };

export type McpToolResponse = {
  content: McpToolContent[];
  isError?: boolean;
};

/**
 * 🎯 Check if a target device is currently connected and online for the user.
 */
function verifyDeviceOnline(userId: string, deviceId: string): boolean {
  const userDevices = WebSocketService.deviceClients.get(userId);
  return Boolean(userDevices && userDevices.has(deviceId));
}

/**
 * 🛑 Standardized Offline Device Error
 */
function offlineDeviceError(deviceId: string): McpToolResponse {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            success: false,
            error: `Device "${deviceId}" is offline or not connected!`,
            hint: "Call 'get_devices_status' to view currently online devices.",
          },
          null,
          2,
        ),
      },
    ],
    isError: true,
  };
}

/**
 * 🎯 Format Tool Response:
 * Tool ka poora response as-is JSON me pass karta hai,
 * sirf `imageBase64` ko alag karke native MCP image block me daalta hai taaki base64 text me na bhare.
 */
function formatToolResponse(
  res: any,
  fallbackMessage?: string,
): McpToolResponse {
  if (!res || typeof res !== "object") {
    return {
      content: [{ type: "text", text: String(res || fallbackMessage || "") }],
    };
  }

  // Poora response as-is rakhenge, sirf imageBase64 ko alag block banayenge aur internal 'cmd' ko remove karenge
  const { imageBase64, cmd, ...rawResult } = res;
  delete rawResult.cmd;

  if (!rawResult.msg && fallbackMessage) {
    rawResult.msg = fallbackMessage;
  }

  const content: McpToolContent[] = [
    {
      type: "text",
      text: JSON.stringify(rawResult, null, 2),
    },
  ];

  // Native Image block if screenshot was captured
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

  const isSuccess =
    rawResult.isSuccess !== undefined
      ? Boolean(rawResult.isSuccess)
      : rawResult.success !== undefined
        ? Boolean(rawResult.success)
        : true;

  const hasFailedExitCode =
    rawResult.exitCode !== undefined &&
    rawResult.exitCode !== null &&
    rawResult.exitCode !== 0;

  return {
    content,
    isError: !isSuccess || hasFailedExitCode,
  };
}

// In-memory registry for tracking daemon tasks spawned through MCP
const trackedDaemonTasks = new Map<
  string,
  { taskId: string; command: string; startedAt: string; deviceId: string }
>();

// TOOL IMPLEMENTATION FUNCTIONS

// Terminal Tool (PowerShell execution)
const terminalTool = async (userId: string, deviceId: string, cmd: string) => {
  if (!verifyDeviceOnline(userId, deviceId)) {
    return offlineDeviceError(deviceId);
  }

  const res = await commandParser(
    userId,
    { action: "terminal", param: { command: cmd } },
    [],
    deviceId,
  );

  const outputText = res.terminalOutput || res.terminalError || res.msg || "";

  // Track background daemon tasks
  const isDaemon =
    res.msg?.toLowerCase().includes("daemon") ||
    outputText.toLowerCase().includes("task id") ||
    Boolean(res.taskId);

  if (isDaemon) {
    const activeTaskId =
      res.taskId ||
      outputText.match(/task_[a-zA-Z0-9_-]+/i)?.[0] ||
      res.msg?.match(/task_[a-zA-Z0-9_-]+/i)?.[0] ||
      `task_${Date.now()}`;

    res.taskId = activeTaskId;

    trackedDaemonTasks.set(activeTaskId, {
      taskId: activeTaskId,
      command: cmd,
      startedAt: new Date().toISOString(),
      deviceId,
    });
  }

  return formatToolResponse(res, "Command executed successfully.");
};

// Screen Capture Tool (Pure Raw Screenshot - Zero Backend Tokens!)
const captureScreenTool = async (
  userId: string,
  deviceId: string,
  prompt?: string,
) => {
  if (!verifyDeviceOnline(userId, deviceId)) {
    return offlineDeviceError(deviceId);
  }

  try {
    // Seedha Companion se raw screenshot mango (Takes only ~200ms!)
    const res = await WebSocketService.sendCmdRequest(userId, deviceId, {
      action: "capture_screen",
      param: "",
    });

    // formatToolResponse is imageBase64 ko native MCP image block me daal dega
    return formatToolResponse(res, "Screen captured successfully.");
  } catch (err: any) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              isSuccess: false,
              msg: `Failed to capture screen: ${err?.message || err}`,
              deviceId,
            },
            null,
            2,
          ),
        },
      ],
      isError: true,
    };
  }
};

// 3. 🚀 Launch App Tool (Opens desktop applications)
const launchAppTool = async (
  userId: string,
  deviceId: string,
  application: string,
) => {
  if (!verifyDeviceOnline(userId, deviceId)) {
    return offlineDeviceError(deviceId);
  }

  const res = await commandParser(
    userId,
    { action: "launch_app", param: { application } },
    [],
    deviceId,
  );

  return formatToolResponse(res, `Successfully launched "${application}".`);
};

// 4. 🔍 Search App Tool (Finds installed applications)
const searchAppTool = async (
  userId: string,
  deviceId: string,
  name: string,
) => {
  if (!verifyDeviceOnline(userId, deviceId)) {
    return offlineDeviceError(deviceId);
  }

  const res = await commandParser(
    userId,
    { action: "search_app", param: { name } },
    [],
    deviceId,
  );

  return formatToolResponse(res, `Search completed for "${name}".`);
};

// 5. 📁 Search Files Tool (Filesystem search)
const searchFilesTool = async (
  userId: string,
  deviceId: string,
  expected_name: string,
) => {
  if (!verifyDeviceOnline(userId, deviceId)) {
    return offlineDeviceError(deviceId);
  }

  const res = await commandParser(
    userId,
    { action: "search", param: { expected_name } },
    [],
    deviceId,
  );

  return formatToolResponse(res, `Search completed for "${expected_name}".`);
};

// 6. 📊 System Info Tool (Hardware telemetry)
const systemInfoTool = async (userId: string, deviceId: string) => {
  if (!verifyDeviceOnline(userId, deviceId)) {
    return offlineDeviceError(deviceId);
  }

  const res = await commandParser(
    userId,
    { action: "system_info", param: {} },
    [],
    deviceId,
  );

  return formatToolResponse(res, "System telemetry retrieved successfully.");
};

// 7. 💻 Get Devices Status (List all registered devices & online status)
const get_devicesTool = async (userId: string) => {
  const user = await UserModel.findById(userId);
  if (!user) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            { success: false, message: "User not found in database." },
            null,
            2,
          ),
        },
      ],
      isError: true,
    };
  }
  const devices = await WebSocketService.GetDevices(userId);
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({ success: true, devices }, null, 2),
      },
    ],
  };
};

// 8. 📜 Task Peek Tool (View live logs of background daemons)
const taskPeekTool = async (
  userId: string,
  deviceId: string,
  taskId: string,
  lastLines: number = 50,
) => {
  if (!verifyDeviceOnline(userId, deviceId)) {
    return offlineDeviceError(deviceId);
  }

  try {
    const res = await WebSocketService.sendCmdRequest(userId, deviceId, {
      action: "peek_task",
      param: { taskId, last_lines: lastLines },
    });
    return formatToolResponse(res, `Logs retrieved for task "${taskId}".`);
  } catch (err: any) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              isSuccess: false,
              msg: `Failed to peek task "${taskId}": ${err?.message || err}`,
              taskId,
              deviceId,
            },
            null,
            2,
          ),
        },
      ],
      isError: true,
    };
  }
};

// 9. 🛑 Task Kill Tool (Terminate background task / process tree)
const taskKillTool = async (
  userId: string,
  deviceId: string,
  taskId: string,
) => {
  if (!verifyDeviceOnline(userId, deviceId)) {
    return offlineDeviceError(deviceId);
  }

  // 1. Abort on server pending tasks map
  WebSocketService.abortPendingTask(taskId);
  trackedDaemonTasks.delete(taskId);

  // 2. Dispatch kill signal to local companion via WebSocket
  const deviceSession = WebSocketService.deviceClients
    .get(userId)
    ?.get(deviceId);
  if (deviceSession) {
    try {
      deviceSession.send(JSON.stringify({ type: "kill_task", taskId }));
    } catch {}
  }

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            success: true,
            message: `Termination signal dispatched to background task "${taskId}" on device "${deviceId}".`,
            taskId,
            deviceId,
          },
          null,
          2,
        ),
      },
    ],
  };
};

// 10. 📋 Get Running Tasks Tool (List all active background daemons)
const getRunningTasksTool = async (userId: string, deviceId: string) => {
  if (!verifyDeviceOnline(userId, deviceId)) {
    return offlineDeviceError(deviceId);
  }

  // Filter tasks belonging to this specific device
  const deviceTasks = Array.from(trackedDaemonTasks.values()).filter(
    (t) => t.deviceId === deviceId,
  );
  const pendingWsTasks = Array.from(WebSocketService.pendingTasks.keys());

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            success: true,
            deviceId,
            activeTasksCount: deviceTasks.length,
            runningTasks: deviceTasks,
            pendingServerTasks: pendingWsTasks,
            message:
              deviceTasks.length === 0
                ? "No background daemon tasks are currently running on this device."
                : `Found ${deviceTasks.length} active background task(s).`,
          },
          null,
          2,
        ),
      },
    ],
  };
};

// ============================================================================
// 📦 ALL 10 MCP TOOLS (WITH RICH DESCRIPTIONS & REQUIRED DEVICE_ID)
// ============================================================================

export const getMcpTools = (userId: string) => {
  return [
    // ------------------------------------------------------------------------
    // 1. GET DEVICES STATUS (PRIMARY DISCOVERY TOOL)
    // ------------------------------------------------------------------------
    {
      name: "get_devices_status",
      body: {
        description: `Get a list of all registered Windows computers for this user, including their device IDs and live Online/Offline status.

### 📌 When to Use:
- ALWAYS call this tool first if you do not know the user's 'deviceId' or want to check which computer is currently connected and online.
- All other tools require a valid 'deviceId' that is currently 'online: true'.

### 💡 Example Input:
{}

### 📤 Sample Output:
{
  "success": true,
  "devices": [
    {
      "id": "672b1234abcd5678ef901234",
      "deviceName": "Kashif-Desktop",
      "online": true
    }
  ]
}`,
        inputSchema: {},
      },
      handler: async () => {
        return await get_devicesTool(userId);
      },
    },

    // ------------------------------------------------------------------------
    // 2. TERMINAL (EXECUTE POWERSHELL COMMAND)
    // ------------------------------------------------------------------------
    {
      name: "terminal",
      body: {
        description: `Execute a PowerShell command on a specific remote Windows PC and return its stdout, stderr, and exit code.

### 📌 When to Use:
- Use to run CLI commands: git, npm, node, python, file inspection (dir, cat), system checks, and running scripts.
- To run long-running servers or background processes, start them normally; the system automatically detects daemons and returns a background 'taskId'.
- Requires an active, online 'deviceId' (retrieve from 'get_devices_status').

### 💡 Example Input:
{
  "deviceId": "672b1234abcd5678ef901234",
  "command": "Get-ChildItem -Path C:\\Users\\Kashif\\Projects -Name"
}

### 📤 Sample Output:
{
  "success": true,
  "output": "Nexus\\nDesktopApp\\nMyAwesomeApp",
  "exitCode": 0
}`,
        inputSchema: {
          deviceId: z
            .string()
            .describe("Target device ID (retrieve from 'get_devices_status')"),
          command: z
            .string()
            .describe("The PowerShell command line string to execute"),
        },
      },
      handler: async ({
        deviceId,
        command,
      }: {
        deviceId: string;
        command: string;
      }) => {
        return await terminalTool(userId, deviceId, command);
      },
    },

    // ------------------------------------------------------------------------
    // 3. CAPTURE SCREEN (VISUAL INSPECTION)
    // ------------------------------------------------------------------------
    {
      name: "capture_screen",
      body: {
        description: `Capture a live screenshot of the user's Windows desktop and return both an AI visual summary and the raw PNG image.

### 📌 When to Use:
- Use whenever the user asks: "What is on my screen?", "Read this error dialog", "Check if my app opened", or when visual verification is required.
- You can optionally provide a 'prompt' to focus the AI inspection on a specific part of the screen.
- Requires an online 'deviceId'.

### 💡 Example Input:
{
  "deviceId": "672b1234abcd5678ef901234",
  "prompt": "Read the red error banner in VS Code"
}

### 📤 Sample Output:
[Text Block]:
{
  "success": true,
  "output": "Active window is VS Code showing a TypeScript syntax error on line 42."
}
[Image Block]: <image/png binary block>`,
        inputSchema: {
          deviceId: z
            .string()
            .describe("Target device ID (retrieve from 'get_devices_status')"),
          prompt: z
            .string()
            .optional()
            .describe(
              "Optional question or instruction to guide visual inspection",
            ),
        },
      },
      handler: async ({
        deviceId,
        prompt,
      }: {
        deviceId: string;
        prompt?: string;
      }) => {
        return await captureScreenTool(userId, deviceId, prompt);
      },
    },

    // ------------------------------------------------------------------------
    // 4. LAUNCH APP (OPEN DESKTOP APPLICATION)
    // ------------------------------------------------------------------------
    {
      name: "launch_app",
      body: {
        description: `Launch or open an application, browser URL, or executable file on the user's Windows PC.

### 📌 When to Use:
- Use when the user asks to open an app: "open notepad", "launch chrome", "start spotify", "open calculator", "open vs code".
- Supports common app names ('notepad', 'chrome', 'spotify', 'calc', 'code', 'explorer', 'taskmgr') or full executable paths.
- Returns candidate executables if the app name matches multiple installed applications.
- Requires an online 'deviceId'.

### 💡 Example Input:
{
  "deviceId": "672b1234abcd5678ef901234",
  "application": "notepad"
}

### 📤 Sample Output:
{
  "success": true,
  "message": "Successfully launched notepad."
}`,
        inputSchema: {
          deviceId: z
            .string()
            .describe("Target device ID (retrieve from 'get_devices_status')"),
          application: z
            .string()
            .describe(
              "Name of the application or executable to launch (e.g. 'notepad', 'chrome', 'spotify')",
            ),
        },
      },
      handler: async ({
        deviceId,
        application,
      }: {
        deviceId: string;
        application: string;
      }) => {
        return await launchAppTool(userId, deviceId, application);
      },
    },

    // ------------------------------------------------------------------------
    // 5. SEARCH APP (INSTALLED SOFTWARE DISCOVERY)
    // ------------------------------------------------------------------------
    {
      name: "search_app",
      body: {
        description: `Search for installed desktop applications and registered software on the user's Windows PC.

### 📌 When to Use:
- Use when you need to verify if an application is installed before launching it, or when the user asks: "Is Blender installed on my PC?".
- Requires an online 'deviceId'.

### 💡 Example Input:
{
  "deviceId": "672b1234abcd5678ef901234",
  "name": "Spotify"
}

### 📤 Sample Output:
{
  "success": true,
  "output": "Found: Spotify.exe at C:\\Users\\Kashif\\AppData\\Roaming\\Spotify\\Spotify.exe"
}`,
        inputSchema: {
          deviceId: z
            .string()
            .describe("Target device ID (retrieve from 'get_devices_status')"),
          name: z
            .string()
            .describe("Name or keyword of the application to search for"),
        },
      },
      handler: async ({
        deviceId,
        name,
      }: {
        deviceId: string;
        name: string;
      }) => {
        return await searchAppTool(userId, deviceId, name);
      },
    },

    // ------------------------------------------------------------------------
    // 6. SEARCH FILES (LOCAL FILE SYSTEM SEARCH)
    // ------------------------------------------------------------------------
    {
      name: "search_files",
      body: {
        description: `Search for files and directories on the user's Windows PC filesystem (Desktop, Documents, and common directories).

### 📌 When to Use:
- Use when the user asks to locate a file: "find report.pdf", "where is my notes document?", "search for *.docx files".
- Requires an online 'deviceId'.

### 💡 Example Input:
{
  "deviceId": "672b1234abcd5678ef901234",
  "expected_name": "quarterly_budget.xlsx"
}

### 📤 Sample Output:
{
  "success": true,
  "output": "C:\\Users\\Kashif\\Documents\\quarterly_budget.xlsx"
}`,
        inputSchema: {
          deviceId: z
            .string()
            .describe("Target device ID (retrieve from 'get_devices_status')"),
          expected_name: z
            .string()
            .describe(
              "Filename or wildcard pattern to search for (e.g. 'budget.xlsx', '*.py')",
            ),
        },
      },
      handler: async ({
        deviceId,
        expected_name,
      }: {
        deviceId: string;
        expected_name: string;
      }) => {
        return await searchFilesTool(userId, deviceId, expected_name);
      },
    },

    // ------------------------------------------------------------------------
    // 7. SYSTEM INFO (HARDWARE & SYSTEM TELEMETRY)
    // ------------------------------------------------------------------------
    {
      name: "system_info",
      body: {
        description: `Retrieve real-time hardware telemetry from the user's Windows PC: CPU load %, RAM usage, battery level, and host OS specs.

### 📌 When to Use:
- Use when the user asks: "How much RAM is free?", "What is my CPU usage?", "Is my battery charging?", or to diagnose PC performance.
- Requires an online 'deviceId'.

### 💡 Example Input:
{
  "deviceId": "672b1234abcd5678ef901234"
}

### 📤 Sample Output:
{
  "success": true,
  "output": "CPU Usage: 14%\\nMemory: 11.2 GB / 16.0 GB Used (70%)\\nBattery: 88% (Charging)\\nOS: Windows 11 Pro 64-bit"
}`,
        inputSchema: {
          deviceId: z
            .string()
            .describe("Target device ID (retrieve from 'get_devices_status')"),
        },
      },
      handler: async ({ deviceId }: { deviceId: string }) => {
        return await systemInfoTool(userId, deviceId);
      },
    },

    // ------------------------------------------------------------------------
    // 8. GET RUNNING TASKS (INSPECT BACKGROUND DAEMONS)
    // ------------------------------------------------------------------------
    {
      name: "get_running_tasks",
      body: {
        description: `List all active background daemon tasks and their task IDs currently running on the specified Windows PC.

### 📌 When to Use:
- Use to discover what background processes (dev servers, watchers, long scripts) are running.
- Returns 'taskId' values that can be passed to 'task_peek' (to inspect logs) or 'task_kill' (to terminate).
- Requires an online 'deviceId'.

### 💡 Example Input:
{
  "deviceId": "672b1234abcd5678ef901234"
}

### 📤 Sample Output:
{
  "success": true,
  "deviceId": "672b1234abcd5678ef901234",
  "activeTasksCount": 1,
  "runningTasks": [
    {
      "taskId": "task_1731002345",
      "command": "npm run dev",
      "startedAt": "2026-11-06T20:50:00Z"
    }
  ]
}`,
        inputSchema: {
          deviceId: z
            .string()
            .describe("Target device ID (retrieve from 'get_devices_status')"),
        },
      },
      handler: async ({ deviceId }: { deviceId: string }) => {
        return await getRunningTasksTool(userId, deviceId);
      },
    },

    // ------------------------------------------------------------------------
    // 9. TASK PEEK (INSPECT LIVE LOGS OF BACKGROUND TASK)
    // ------------------------------------------------------------------------
    {
      name: "task_peek",
      body: {
        description: `Peek at the live, recent stdout and stderr output of a running background daemon task without blocking execution.

### 📌 When to Use:
- Use to check on a background dev server or process: "Did the server start?", "Is there any build error?", "Show recent logs of my task".
- Retrieve 'taskId' from 'get_running_tasks' or from the original 'terminal' command output.
- Requires an online 'deviceId'.

### 💡 Example Input:
{
  "deviceId": "672b1234abcd5678ef901234",
  "taskId": "task_1731002345",
  "last_lines": 30
}

### 📤 Sample Output:
{
  "success": true,
  "output": "VITE v5.4.10 ready in 340 ms\\n➜ Local:   http://localhost:5173/\\n➜ Network: use --host to expose"
}`,
        inputSchema: {
          deviceId: z
            .string()
            .describe("Target device ID (retrieve from 'get_devices_status')"),
          taskId: z
            .string()
            .describe(
              "The task ID returned when the background command was started",
            ),
          last_lines: z
            .number()
            .optional()
            .describe("Number of recent lines to retrieve (default: 50)"),
        },
      },
      handler: async ({
        deviceId,
        taskId,
        last_lines,
      }: {
        deviceId: string;
        taskId: string;
        last_lines?: number;
      }) => {
        return await taskPeekTool(userId, deviceId, taskId, last_lines);
      },
    },

    // ------------------------------------------------------------------------
    // 10. TASK KILL (TERMINATE BACKGROUND PROCESS TREE)
    // ------------------------------------------------------------------------
    {
      name: "task_kill",
      body: {
        description: `Terminate, stop, or kill a running background daemon task or process tree on the user's Windows PC.

### 📌 When to Use:
- Use when the user asks to stop a background process: "stop the dev server", "kill task 123", "cancel the watcher".
- Retrieve 'taskId' from 'get_running_tasks'.
- Requires an online 'deviceId'.

### 💡 Example Input:
{
  "deviceId": "672b1234abcd5678ef901234",
  "taskId": "task_1731002345"
}

### 📤 Sample Output:
{
  "success": true,
  "message": "Termination signal dispatched to background task 'task_1731002345' on device '672b1234abcd5678ef901234'.",
  "taskId": "task_1731002345",
  "deviceId": "672b1234abcd5678ef901234"
}`,
        inputSchema: {
          deviceId: z
            .string()
            .describe("Target device ID (retrieve from 'get_devices_status')"),
          taskId: z
            .string()
            .describe("Task ID of the background task to terminate"),
        },
      },
      handler: async ({
        deviceId,
        taskId,
      }: {
        deviceId: string;
        taskId: string;
      }) => {
        return await taskKillTool(userId, deviceId, taskId);
      },
    },
  ];
};
