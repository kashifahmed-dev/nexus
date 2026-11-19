import { ToolSchema, ToolContext } from "../../Types/main.types.js";
import { WebSocketService } from "../../../services/websocket/websocket.main.service.js";

const taskKillCall = async (taskId: string, ctx?: ToolContext) => {
  if (!ctx?.userId || !ctx?.deviceId) {
    return "Error: No target device selected or device is offline.";
  }

  // Companion handles both action: "kill_task" and type: "kill_task"
  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "kill_task",
    taskId,
    param: { taskId },
  });

  return res?.msg || res?.terminalOutput || `Killed task '${taskId}'.`;
};

export const task_kill: ToolSchema = {
  name: "task_kill",
  description:
    "Terminates a running background task or process by its taskId on the user's PC.",
  example: '{ "taskId": "task_123" }',
  params: "{taskId: string}",
  showInUI: true,
  callFunc: (args: any, ctx?: ToolContext) =>
    taskKillCall(args?.taskId || args?.task_id, ctx),
};
