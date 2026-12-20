import { ToolSchema, ToolContext } from "../Types/main.types.js";
import { WebSocketService } from "../../services/websocket/websocket.main.service.js";

const systemInfoCall = async (ctx?: ToolContext) => {
  if (!ctx?.userId || !ctx?.deviceId) {
    return "Error: No target device selected or device is offline.";
  }

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "system_info",
  });

  return res?.terminalOutput || res?.msg || JSON.stringify(res);
};

export const system_info: ToolSchema = {
  name: "system_info",
  description:
    "Retrieves hardware and operating system specifications from the user's PC (OS, CPU, RAM, GPU, Disks).",
  example: "{}",
  params: "{}",
  showInUI: true,
  callFunc: (_args: any, ctx?: ToolContext) => systemInfoCall(ctx),
};
