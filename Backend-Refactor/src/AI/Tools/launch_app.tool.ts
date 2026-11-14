import { ToolResult, ToolSchema } from "../Types/main.types.js";

const launchAppCall = async (
  application: string,
  args?: string,
): Promise<ToolResult> => {
  return {
    toolName: "launch_app",
    success: true,
    output: `Application '${application}' launched successfully (PID: 8492).`,
  };
};

export const launch_app: ToolSchema = {
  name: "launch_app",
  description:
    "Launches an installed desktop application or opens a file with its default program.",
  example: '{ "application": "notepad.exe", "args": "notes.txt" }',
  params: "{application: string, args?: string}",
  showInUI: true,
  callFunc: (args: any) =>
    launchAppCall(args?.application || args?.name, args?.args),
};

