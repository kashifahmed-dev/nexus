import { ToolSchema } from "../Types/main.types.js";

const terminalToolCall = async (command: string) => {
  const response = "Terminal Response for command: " + command;
  return response;
};

export const terminal: ToolSchema = {
  name: "terminal",
  description: "Used to run powershell commands on the user's pc",
  example: '{ "command": "Get-ChildItem -Path $env:USERPROFILE\\\\Desktop" }',
  params: "{command: string}",
  showInUI: true,
  callFunc: (args: any) =>
    terminalToolCall(typeof args === "string" ? args : args?.command || ""),
};
