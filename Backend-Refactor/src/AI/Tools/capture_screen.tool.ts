import { uploadScreenshotToCloudinary } from "../../services/claudinary.service.js";
import { custom_agents } from "../agents/index.js";
import { imageSummarizerInit } from "../agents/summarizer.agent.js";
import { ToolResult, ToolSchema } from "../Types/main.types.js";

/**  Direct Base64 image to the MCP Client
 */
const mcpScreenCapture = async (prompt?: string): Promise<ToolResult> => {
  return {
    toolName: "capture_screen",
    success: true,
    output: prompt
      ? `Screenshot taken for prompt: ${prompt}`
      : "Screenshot captured successfully.",
    image: "https://via.placeholder.com/1280x720.png?text=Desktop+Screenshot",
  };
};

/**
 * Capture the Screen of the user and returns the Summary For only the nexus agent
 */
const captureScreenCall = async (prompt?: string) => {
  const base64: string = "data:image/png;examplebase64imagedata";
  const res = await custom_agents.imageSummarizer.workLoop({
    request: prompt || "Analyze and describe what is visible on this screen.",
    imageBase64: base64,
  });
  const summary: string = res.finalMessage;
  const claudinaryUrl = await uploadScreenshotToCloudinary(base64);

  return {
    toolName: "capture_screen",
    success: true,
    output:
      summary ||
      (prompt
        ? `Screenshot taken for prompt: ${prompt}`
        : "Screenshot captured successfully."),
    image: claudinaryUrl || "",
    imageBase64: base64,
  };
};

export const display_content: ToolSchema = {
  name: "display_content",
  description:
    "Captures a desktop screenshot of the user's primary monitor. And give the summary based on the query or of the entire screen content",
  example: '{ "prompt": "Check if Visual Studio Code window is visible" }',
  params: "{prompt?: string}",
  showInUI: true,
  callFunc: (args: any) => captureScreenCall(args.parameters),
};

export const screenshot: ToolSchema = {
  name: "screenshot",
  description: "Captures a desktop screenshot of the user's primary monitor.",
  example: "data:image?lksdfjlsjd;", // need to define in the broader way
  showInUI: true,
  callFunc: () => mcpScreenCapture(),
};
