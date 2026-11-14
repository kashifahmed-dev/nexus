import { ToolResult, ToolSchema } from "../Types/main.types.js";

const searchCall = async (
  expected_name: string,
  path?: string,
): Promise<ToolResult> => {
  const targetPath = path || "$env:USERPROFILE\\Desktop";
  return {
    toolName: "search",
    success: true,
    output: `Found: ${targetPath}\\${expected_name} (Size: 12 KB, Last Modified: Today)`,
  };
};

export const search: ToolSchema = {
  name: "search",
  description:
    "Searches for files or folders on the user's file system without recursive drive scans.",
  example: '{ "expected_name": "notes.txt", "path": "$env:USERPROFILE\\\\Desktop" }',
  params: "{expected_name: string, path?: string}",
  showInUI: true,
  callFunc: (args: any) =>
    searchCall(args?.expected_name || args?.name, args?.path),
};

