import { ToolSchema, ToolContext } from "../Types/main.types.js";
import { WebSocketService } from "../../services/websocket/websocket.main.service.js";

const searchAppCall = async (
  name: string,
  extension?: string,
  ctx?: ToolContext,
) => {
  if (!ctx?.userId || !ctx?.deviceId) {
    return "Error: No target device selected or device is offline.";
  }

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "search_app",
    param: {
      name,
      extension: extension || "",
    },
  });

  return res?.terminalOutput || res?.msg || `No apps found matching '${name}'.`;
};

export const search_app: ToolSchema = {
  name: "search_app",
  description:
    "Searches for installed applications or executables on the user's PC.",
  example: '{ "name": "chrome" }',
  params: "{name: string, extension?: string}",
  showInUI: true,
  callFunc: (args: any, ctx?: ToolContext) =>
    searchAppCall(args?.name || args?.appName, args?.extension, ctx),
};
