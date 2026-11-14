import { ToolSchema } from "../Types/main.types.js";

/**
 * Converts a Nexus Tool into an official MCP Tool definition.
 */
export const toMcpTool = (tool: ToolSchema) => ({
  name: tool.name,
  description: `${tool.description}\n\nExample: ${tool.example}`,
  inputSchema: tool.inputSchema ?? {
    type: "object",
    properties: {},
  },
  handler: async (args: any) => {
    return await tool.callFunc(args);
  },
});
