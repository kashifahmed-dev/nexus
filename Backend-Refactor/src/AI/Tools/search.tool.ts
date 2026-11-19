import { ToolSchema, ToolContext } from "../Types/main.types.js";
import { WebSocketService } from "../../services/websocket/websocket.main.service.js";

const searchCall = async (
  expected_name: string,
  path?: string,
  ctx?: ToolContext,
) => {
  if (!ctx?.userId || !ctx?.deviceId) {
    return "Error: No target device selected or device is offline.";
  }

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "search",
    param: {
      expected_name,
      path: path || "",
    },
  });

  return res?.terminalOutput || res?.msg || "No files found.";
};

export const search: ToolSchema = {
  name: "search",
  description:
    "Searches for files or folders on the user's file system without recursive drive scans.",
  example:
    '{ "expected_name": "notes.txt", "path": "$env:USERPROFILE\\\\Desktop" }',
  params: "{expected_name: string, path?: string}",
  showInUI: true,
  callFunc: (args: any, ctx?: ToolContext) =>
    searchCall(args?.expected_name || args?.name, args?.path, ctx),
};
