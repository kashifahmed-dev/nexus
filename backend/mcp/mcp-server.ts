import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { mcp_server } from "./mcp-instance.js";
import { connectDB } from "../db/connectDB.js";

async function mcp_start() {
  try {
    // 1. Pehle MongoDB connect karo
    await connectDB();
    // 2. Stdio transport connect karo
    const transport = new StdioServerTransport();
    await mcp_server.connect(transport);
  } catch (error) {
    console.error("Failed to start MCP server:", error);
    process.exit(1);
  }
}

export default mcp_start;
mcp_start();
