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
        ["capture_screen"] = (cmd, raw) => Task.FromResult<CommandResponse?>(HandleCaptureScreen(raw)),
    };
    private static async Task SendResponseAsync(CommandResponse cmdResponse, string requestId, CancellationToken ct)
    {
        await WebSocketClientService.BroadcastEventAsync(new { type = "cmd_response", requestId, cmdResponse }, ct);
    }

    public static async Task<bool> HandleRunCmdAsync(JsonNode? json, CancellationToken ct = default)
    {
        string? requestId = json?["requestId"]?.GetValue<string>();
        var cmdNode = json?["cmd"];
        if (string.IsNullOrEmpty(requestId) || cmdNode == null) return false;
        // if cmd aarrives as raw string
        if (cmdNode is JsonValue val && val.TryGetValue(out string? rawStr))
        {
            try { cmdNode = JsonNode.Parse(rawStr) ?? cmdNode; } catch { }
        }
        string action = (cmdNode as JsonObject)?["action"]?.GetValue<string>() ?? "";
        string rawCmd = cmdNode.ToJsonString();

        if (!DeviceStateManager.IsServiceEnabled)
        {
            await SendResponseAsync(
                new CommandResponse
                {
                    Cmd = rawCmd,
                    Msg = "Command Executions is disabled on this device",
                    TerminalOutput = "",
                    TerminalError = "Command excutions Disabled",
                    IsSuccess = false,
                    ExitCode = 1,
                },
                requestId, ct
            );
            return true;
        }
        try
        {
            if (!_handlers.TryGetValue(action, out var handler)) return false;
            var response = await handler(cmdNode, rawCmd);
            if (response != null)
            {
                await SendResponseAsync(response, requestId, ct);
            }
            return true;
        }
        catch (Exception ex)
        {
            await SendResponseAsync(new CommandResponse
            {
                Cmd = rawCmd,
                Msg = $"Local agent error: {ex.Message}",
                TerminalError = ex.Message,
                IsSuccess = false,
                ExitCode = 1
            }, requestId, ct);
            return true;
        }
    }

    // Tools Hanlders...
    private static CommandResponse HandleSystemInfo(string rawCmd) => new()
    {
        Cmd = rawCmd,
        Msg = "System info retrieved",
        TerminalOutput = SystemInfoService.GetSystemInfoJson(),
        IsSuccess = true,
        ExitCode = 0
    };
    private static CommandResponse HandleCaptureScreen(string rawCmd)
    {
        var (success, base64, msg) = CaptureScreenShots.CaptureScreen();
        return new CommandResponse
        {
            Cmd = rawCmd,
            Msg = success ? "Screenshot Captured" : msg,
            TerminalOutput = success ? "ScreenShot Captured" : "",
            TerminalError = success ? "" : msg,
            IsSuccess = success,
            ExitCode = success ? 0 : 1,
            ImageBase64 = success ? base64 : null
        };
    }


}