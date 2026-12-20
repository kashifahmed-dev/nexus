import { ToolSchema, ToolContext } from "../../Types/main.types.js";
import { WebSocketService } from "../../../services/websocket/websocket.main.service.js";

const taskInputCall = async (
  taskId: string,
  inputText: string,
  ctx?: ToolContext,
) => {
  if (!ctx?.userId || !ctx?.deviceId) {
    return "Error: No target device selected or device is offline.";
  }

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    action: "task_input",
    param: {
      taskId,
      input: inputText,
    },
  });

  return res?.msg || res?.terminalOutput || `Input sent to task '${taskId}'.`;
};

export const task_input: ToolSchema = {
  name: "task_input",
  description:
    "Sends interactive keyboard input (stdin) to a running background task on the user's PC.",
  example: '{ "taskId": "task_123", "inputText": "y\\n" }',
  params: "{taskId: string, inputText: string}",
  showInUI: true,
  callFunc: (args: any, ctx?: ToolContext) =>
    taskInputCall(
      args?.taskId || args?.task_id,
      args?.inputText || args?.input || args?.text,
      ctx,
    ),
};
