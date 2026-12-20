import { WebSocketService } from "../../../services/websocket/websocket.main.service.js";
import { ToolContext } from "../../Types/main.types.js";

const task_run = async (
  goal: string,
  terminal_cmd: string,
  ctx: ToolContext,
): Promise<string> => {
  if (!ctx.userId) return "Error UserId not given";
  if (!ctx.deviceId) return "Error DeviceId not given";

  const res = await WebSocketService.sendCmdRequest(ctx.userId, ctx.deviceId, {
    type: "",
  });
  return res?.terminalOutput;
};
