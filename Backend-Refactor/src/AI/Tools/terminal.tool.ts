import { ToolSchema, ToolContext } from "../Types/main.types.js";
import { WebSocketService } from "../../services/websocket/websocket.main.service.js";

const terminalToolCall = async (command: string, ctx?: ToolContext) => {
  if (!ctx?.userId || !ctx?.deviceId) {
    return "Error: No target device selected or device is offline.";
  }

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "terminal",
    command,
  });

  return res?.terminalOutput || res?.msg || "Command executed.";
};

export const terminal: ToolSchema = {
  name: "terminal",
  description: "Used to run powershell commands on the user's pc",
  example: '{ "command": "Get-ChildItem -Path $env:USERPROFILE\\\\Desktop" }',
  params: "{command: string}",
  showInUI: true,
  callFunc: (args: any, ctx?: ToolContext) =>
    terminalToolCall(
      typeof args === "string" ? args : args?.command || "",
      ctx,
    ),
};
