import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getMcpTools } from "./mcp-tools.js";

/**
 * 🎯 Factory jo user ke tools ko McpServer se bind karta hai
 */

function safeStringify(obj: unknown): string {
  const seen = new WeakSet();
  return JSON.stringify(
    obj,
    (_key, value) => {
      if (typeof value === "object" && value !== null) {
        if (seen.has(value)) {
          return "[Circular]";
        }
        seen.add(value);
      }
      return value;
    },
    2,
  );
}

export function createMcpServer(
  userId: string = process.env.DEFAULT_USER_ID || "default-user",
): McpServer {
  const server = new McpServer(
    {
      name: "Nexus-MCP",
      version: "1.0.0",
    },
    {
      capabilities: {
        resources: {},
        prompts: {},
      },
    },
  );

  // 1. Apne banaye hue tools load karo
  const tools = getMcpTools(userId);

  // 2. Har tool ko MCP server me register karo
  tools.forEach((tool) => {
    server.registerTool(tool.name, tool.body as any, async (args: any) => {
      try {
        const result = await tool.handler(args);

        // Agar result pehle se MCP format { content: [...] } me hai, direct return karo (e.g. images / text)
        if (result && typeof result === "object" && "content" in result) {
          return result as any;
        }

        return {
          content: [{ type: "text", text: safeStringify(result) }],
        };
      } catch (err: any) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Error: ${err?.message || String(err)}`,
            },
          ],
        };
      }
    });
  });

  return server;
}

// Stdio / CLI testing ke liye default instance:
export const mcp_server = createMcpServer();
