import { ToolResult, ToolSchema, ToolContext } from "../Types/main.types.js";
import { WebSocketService } from "../../services/websocket/websocket.main.service.js";
import { getAgents } from "../agents/index.js";
import { prisma } from "../../DB/connect.db.js";

/**
 * Direct Base64 image to the MCP Client
//  */
// const mcpScreenCapture = async (prompt?: string): Promise<ToolResult> => {
//   return {
//     toolName: "capture_screen",
//     success: true,
//     output: prompt
//       ? `Screenshot taken for prompt: ${prompt}`
//       : "Screenshot captured successfully.",
//     image: "https://via.placeholder.com/1280x720.png?text=Desktop+Screenshot",
//   };
// };

/**
 * Capture the Screen of the user and returns the Summary for the nexus agent.
 * Connects directly to the companion PC via WebSocket.
 */
const captureScreenCall = async (
  prompt?: string,
  ctx?: ToolContext,
): Promise<ToolResult> => {
  if (!ctx?.userId || !ctx?.deviceId) {
    return {
      toolName: "capture_screen",
      success: false,
      output: "Error: No target device selected or device is offline.",
    };
  }

  try {
    const res = await WebSocketService.sendCmdRequest(
      ctx.userId,
      ctx.deviceId,
      {
        action: "capture_screen",
      },
    );

    const base64: string = res?.imageBase64 || "";
    if (!base64) {
      return {
        toolName: "capture_screen",
        success: false,
        output:
          res?.terminalError ||
          res?.msg ||
          "Failed to capture screenshot from companion device.",
      };
    }

    let summary = "";
    try {
      const aiRes = await getAgents().imageSummarizer.workLoop({
        request:
          prompt || "Analyze and describe what is visible on this screen.",
        imageBase64: base64,
      });
      summary = aiRes.finalMessage;
    } catch {
      summary = prompt
        ? `Screenshot taken for prompt: ${prompt}`
        : "Screenshot captured successfully.";
    }
    const imageId: string | undefined = res?.imageId;
    if (imageId) {
      await prisma.image.create({
        data: {
          imageId,
          deviceId: ctx.deviceId,
          size: Buffer.byteLength(base64, "base64"), // optional
        },
      });
    }

    return {
      toolName: "capture_screen",
      success: true,
      output: summary,
      imageId,
      deviceId: ctx.deviceId,
      imageBase64: base64,
    };
  } catch (err: any) {
    return {
      toolName: "capture_screen",
      success: false,
      output: `Screenshot capture failed: ${err?.message || err}`,
      error: String(err?.message || err),
    };
  }
};

/**
 * For the Nexus Agent (as it has only summary to get)
 */
export const display_content: ToolSchema = {
  name: "display_content",
  description:
    "Captures a desktop screenshot of the user's primary monitor. And give the summary based on the query or of the entire screen content",
  example: '{ "prompt": "Check if Visual Studio Code window is visible" }',
  params: "{prompt?: string}",
  showInUI: true,
  callFunc: (args: any, ctx?: ToolContext) =>
    captureScreenCall(args?.prompt || args?.parameters, ctx),
};
/**
 * For the MCP LLMs
 */
export const screenshot: ToolSchema = {
  name: "screenshot",
  description: "Captures a desktop screenshot of the user's primary monitor.",
  example: "{}",
  showInUI: true,
  callFunc: (args: any, ctx?: ToolContext) =>
    captureScreenCall(args?.prompt, ctx),
};
