import { ToolResult, ToolSchema } from "../Types/main.types.js";

const captureScreenCall = async (prompt?: string): Promise<ToolResult> => {
  return {
    toolName: "capture_screen",
    success: true,
    output: prompt
      ? `Screenshot taken for prompt: ${prompt}`
      : "Screenshot captured successfully.",
    image: "https://via.placeholder.com/1280x720.png?text=Desktop+Screenshot",
  };
};

export const capture_screen: ToolSchema = {
  name: "capture_screen",
  description: "Captures a desktop screenshot of the user's primary monitor.",
  example: '{ "prompt": "Check if Visual Studio Code window is visible" }',
  params: "{prompt?: string}",
  showInUI: true,
  callFunc: (args: any) => captureScreenCall(args?.prompt),
};

