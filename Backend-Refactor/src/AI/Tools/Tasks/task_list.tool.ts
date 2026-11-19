import { ToolSchema, ToolContext } from "../../Types/main.types.js";
import { WebSocketService } from "../../../services/websocket/websocket.main.service.js";

const taskListCall = async (ctx?: ToolContext) => {
  if (!ctx?.userId || !ctx?.deviceId) {
    return "Error: No target device selected or device is offline.";
  }

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "get_running_tasks",
  });

  return res?.terminalOutput || res?.msg || "No running tasks.";
};

export const task_list: ToolSchema = {
  name: "task_list",
  description:
    "Lists all active running background terminal tasks and recently finished processes on the user's PC.",
  example: "{}",
  params: "{}",
  showInUI: true,
  callFunc: (_args: any, ctx?: ToolContext) => taskListCall(ctx),
};
