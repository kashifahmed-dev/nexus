import { ToolSchema, ToolContext } from "../Types/main.types.js";
import { WebSocketService } from "../../services/websocket/websocket.main.service.js";

const terminalToolCall = async (
  command: string,
  goal?: string,
  ctx?: ToolContext,
) => {
  if (!ctx?.userId || !ctx?.deviceId) {
    return "Error: No target device selected or device is offline.";
  }

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "terminal",
    command,
    ...(goal ? { taskGoal: goal } : {}),
  });

  return res?.terminalOutput || res?.msg || "Command executed.";
};

export const terminal: ToolSchema = {
  name: "terminal",
  description: "Used to run powershell commands on the user's pc",
  example:
    '{ "command": "Get-ChildItem -Path $env:USERPROFILE\\\\Desktop", "goal": "List desktop files" }',
  params: "{command: string, goal?: string}",
  showInUI: true,
  callFunc: (args: any, ctx?: ToolContext) =>
    terminalToolCall(
      typeof args === "string" ? args : args?.command || "",
      typeof args === "object" && args ? args.task_goal || args.goal : undefined,
      ctx,
    ),
};
