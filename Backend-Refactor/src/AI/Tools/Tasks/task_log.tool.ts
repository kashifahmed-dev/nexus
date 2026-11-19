import { ToolSchema, ToolContext } from "../../Types/main.types.js";
import { WebSocketService } from "../../../services/websocket/websocket.main.service.js";

const taskLogCall = async (
  taskId: string,
  lastLines: number = 50,
  ctx?: ToolContext,
) => {
  if (!ctx?.userId || !ctx?.deviceId) {
    return "Error: No target device selected or device is offline.";
  }

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "peek_task",
    param: {
      taskId,
      last_lines: lastLines,
    },
  });

  return res?.terminalOutput || res?.msg || `No logs found for task '${taskId}'.`;
};

export const task_log: ToolSchema = {
  name: "task_log",
  description:
    "Peeks at recent output lines and logs of a long-running background task on the user's PC.",
  example: '{ "taskId": "task_123", "lastLines": 50 }',
  params: "{taskId: string, lastLines?: number}",
  showInUI: true,
  callFunc: (args: any, ctx?: ToolContext) =>
    taskLogCall(args?.taskId || args?.task_id, args?.lastLines || args?.last_lines, ctx),
};
