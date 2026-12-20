import { ToolSchema, ToolContext } from "../Types/main.types.js";
import { WebSocketService } from "../../services/websocket/websocket.main.service.js";

const launchAppCall = async (
  application: string,
  args?: string,
  ctx?: ToolContext,
) => {
  if (!ctx?.userId || !ctx?.deviceId) {
    return "Error: No target device selected or device is offline.";
  }

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "launch_app",
    param: {
      application,
      arguments: args || "",
    },
  });

  return (
    res?.msg || res?.terminalOutput || `Application '${application}' launched.`
  );
};

export const launch_app: ToolSchema = {
  name: "launch_app",
  description:
    "Launches an installed desktop application or opens a file with its default program.",
  example: '{ "application": "notepad.exe", "args": "notes.txt" }',
  params: "{application: string, args?: string}",
  showInUI: true,
  callFunc: (args: any, ctx?: ToolContext) =>
    launchAppCall(args?.application || args?.name, args?.args, ctx),
};
