import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { registerMCPTools } from "../../AI/Helpers/mcp-tool.js";
export const createMCPServer = (userId: string) => {
  const server = new McpServer({
    name: "nexus-mcp",
    version: "2.0.0",
  });
  registerMCPTools(server, userId);
  return server;
};

const mcpHandler = createMcpHandler((ctx) =>
  createMCPServer(String(ctx.authInfo?.extra?.userId || "")),
);
export const mcpNodeHandler = toNodeHandler(mcpHandler);
