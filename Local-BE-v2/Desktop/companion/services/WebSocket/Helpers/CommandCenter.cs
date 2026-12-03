// ALl the Comamnd or incoming payload type goes in this file ...
using System.Text.Json.Nodes;
using Nexus.Agent.Models;
using Nexus.Agent.Services.Websocket;
namespace Nexus.Agent.Services.Websocket.Helpers;
public static class CommandCenter
{
    private delegate Task<CommandResponse?> CommandHandler(JsonNode? payload, string argument);
    private static readonly Dictionary<string, CommandHandler> _handlers =
    new(StringComparer.OrdinalIgnoreCase)
    {
        ["system_info"] = (cmd, raw) => Task.FromResult<CommandResponse?>(HandleSystemInfo(raw)),
    };
    private static CommandResponse HandleSystemInfo(string rawCmd) => new()
    {
        Cmd = rawCmd,
        Msg = "System info retrieved",
        TerminalOutput = SystemInfoService.GetSystemInfoJson(),
        IsSuccess = true,
        ExitCode = 0
    };
}