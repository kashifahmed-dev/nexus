// ALl the Comamnd or incoming payload type goes in this file ...
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using System.Text.Encodings.Web;
using Nexus.Agent.Models;
using Nexus.Agent.Services.Tools;
using Nexus.Agent.Services.Tools.Tasks;
using Nexus.Agent.Services.Websocket;
namespace Nexus.Agent.Services.Websocket.Helpers;

public static class CommandCenter
{
    private delegate Task<CommandResponse?> CommandHandler(JsonNode? payload, string argument);
    private static readonly Dictionary<string, CommandHandler> _handlers =
    new(StringComparer.OrdinalIgnoreCase)
    {
        ["system_info"] = (cmd, raw) => Task.FromResult<CommandResponse?>(HandleSystemInfo(raw)),
        ["capture_screen"] = async (cmd, raw) => await HandleCaptureScreen(raw),
        ["get_images"] = HandleGetImagesByIds,
        ["delete_images"] = HandleDeleteImagesByIds,
        ["launch_app"] = HandleLaunchAppAsync,
        ["search_app"] = HandleSearchAppAsync,
        ["search"] = HandleSearchAsync,
        ["terminal"] = HandleTerminalAsync,
        ["read_file"] = HandleReadFileAsync,
        ["write_file"] = HandleWriteFileAsync,
        ["grep_search"] = HandleGrepSearchAsync,
    };
    //Return the string from json node
    private static string? ReadString(JsonNode? node) =>
        node is JsonValue val ? (val.TryGetValue(out string? str) ? str : val.ToString()) : null;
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
        if (DeviceStateManager.IsToolDisabled(action,cmdNode))
        {
            await SendResponseAsync(
                new CommandResponse
                {
                    Cmd = rawCmd,
                    Msg = $"Tool '{action}' is disabled on this device",
                    TerminalOutput = "",
                    TerminalError = $"Tool '{action}' is disabled in device settings.",
                    IsSuccess = false,
                    ExitCode = 1,
                },
                requestId, ct
            );
            return true;
        }
        try
        {
            var response = await TaskService.TryHandleTaskAsync(action, cmdNode, rawCmd);
            if (response == null)
            {
                if (!_handlers.TryGetValue(action, out var handler))
                {
                    // WHY: Reply with an error instead of returning silently so the cloud caller doesn't wait for timeout.
                    await SendResponseAsync(
                        new CommandResponse
                        {
                            Cmd = rawCmd,
                            Msg = $"Unknown command action '{action}'.",
                            TerminalError = $"Unsupported action: {action}",
                            IsSuccess = false,
                            ExitCode = 1
                        },
                        requestId, ct);
                    return true;
                }
                response = await handler(cmdNode, rawCmd);
            }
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
    private static async Task<CommandResponse?> HandleGetImagesByIds(JsonNode? cmd, string rawCmd)
    {
        var cmdObj = cmd as JsonObject;
        var paramObj = cmdObj?["param"] as JsonObject;
        var idsNode = paramObj?["imageIds"] ?? cmdObj?["imageIds"];
        string[] imageIds = idsNode is JsonArray arr
                            ? [.. arr.Select(ReadString)
                                .Where(s => !string.IsNullOrWhiteSpace(s))
                                .Select(s => s!)]
                            : [];
        if (imageIds.Length == 0)
        {
            return new CommandResponse
            {
                Cmd = rawCmd,
                Msg = "imageIds array is required",
                TerminalError = "imageIds array is required",
                IsSuccess = false,
                ExitCode = 1
            };
        }
        var (success, images, msg) = await CaptureScreenShots.GetImagesBase64ByIds(imageIds);
        return new CommandResponse
        {
            Cmd = rawCmd,
            Msg = msg,
            TerminalOutput = success ? msg : "",
            TerminalError = success ? "" : msg,
            IsSuccess = success,
            ExitCode = success ? 0 : 1,
            Images = images
        };

    }
    private static async Task<CommandResponse?> HandleDeleteImagesByIds(JsonNode? cmd, string rawCmd)
    {
        var cmdObj = cmd as JsonObject;
        var param = cmdObj?["param"] as JsonObject;
        var idsNode = param?["imageIds"] ?? cmdObj?["imageIds"];
        string[] imageIds = idsNode is JsonArray arr
                            ? [
                                .. arr.Select(ReadString)
                                      .Where(s => !string.IsNullOrWhiteSpace(s))
                                      .Select(s => s!)
                            ]
                            : [];
        if (imageIds.Length == 0)
        {
            return new CommandResponse
            {
                Cmd = rawCmd,
                Msg = "imageIds array is required",
                TerminalError = "imageIds array is required",
                IsSuccess = false,
                ExitCode = 1
            };
        }
        var (success, msg) = await CaptureScreenShots.DeleteImageBase64ByIds(imageIds);
        return new CommandResponse
        {
            Cmd = rawCmd,
            Msg = msg,
            TerminalOutput = success ? msg : "",
            TerminalError = success ? "" : msg,
            IsSuccess = success,
            ExitCode = success ? 0 : 1,
        };

    }
    private static async Task<CommandResponse> HandleCaptureScreen(string rawCmd)
    {
        var (success, base64, ImageId, msg) = await CaptureScreenShots.CaptureScreen();
        if (success)
        {
            _ = ProcessHandler.SendPipeEventAsync("SCREEN_CAPTURED", new { msg = "screen captured successfully" });
        }
        return new CommandResponse
        {
            Cmd = rawCmd,
            Msg = success ? "Screenshot Captured" : msg,
            TerminalOutput = success ? "ScreenShot Captured" : "",
            TerminalError = success ? "" : msg,
            ImageId = ImageId,
            IsSuccess = success,
            ExitCode = success ? 0 : 1,
            ImageBase64 = success ? base64 : null
        };
    }
    private static async Task<CommandResponse?> HandleLaunchAppAsync(JsonNode? cmdNode, string rawCmd)
    {
        var cmdObj = cmdNode as JsonObject;
        var paramNode = cmdObj?["param"];
        var paramObj = paramNode as JsonObject;

        string? targetApp = (
            ReadString(paramObj?["application"])
            ?? ReadString(paramObj?["path"])
            ?? ReadString(cmdObj?["application"])
            ?? ReadString(paramNode)
        )?.Trim();
        await ProcessHandler.SendPipeEventAsync("LAUNCHING_APP", new { msg = "Launching the app", targetApp });
        string? targetArgs =
            ReadString(paramObj?["arguments"])
            ?? ReadString(paramObj?["args"])
            ?? ReadString(cmdObj?["arguments"])
            ?? ReadString(cmdObj?["args"]);

        if (string.IsNullOrWhiteSpace(targetApp))
        {
            return new CommandResponse
            {
                Cmd = rawCmd,
                Msg = "Application name is required",
                TerminalOutput = "Application name is required",
                IsSuccess = false,
                ExitCode = 1
            };
        }

        return await ProcessLauncher.StartApplication(new StartAppDto
        {
            Application = targetApp,
            Arguments = targetArgs
        });
    }

    private static async Task<CommandResponse?> HandleSearchAppAsync(JsonNode? cmdNode, string rawCmd)
    {
        var paramNode = (cmdNode as JsonObject)?["param"];
        var p = paramNode is JsonObject ? paramNode.Deserialize<SearchAppParams>(WebSocketClientService._jsonOptions) : null;

        string appName = p?.Name ?? p?.AppName ?? ReadString(paramNode) ?? "";

        var appResults = await SearchServices.SearchApp(appName, 15, p?.Extension);
        return new CommandResponse
        {
            Cmd = rawCmd,
            Msg = $"Found {appResults.Count} apps",
            TerminalOutput = JsonSerializer.Serialize(appResults, WebSocketClientService._jsonOptions),
            IsSuccess = appResults.Count > 0,
            ExitCode = 0,
        };
    }
    private static async Task<CommandResponse?> HandleSearchAsync(JsonNode? cmdNode, string rawCmd)
    {
        var paramNode = (cmdNode as JsonObject)?["param"];
        var p = paramNode is JsonObject ? paramNode.Deserialize<SearchParams>(WebSocketClientService._jsonOptions) : null;
        string query = p?.ExpectedName ?? p?.Name ?? ReadString(paramNode) ?? "";
        int maxDepth = p?.IsDeepSearch == true ? 8 : 4;
        SearchType sType = p?.Type?.ToLowerInvariant() switch
        {
            "folder" => SearchType.Folder,
            "file" => SearchType.File,
            _ => SearchType.Both,
        };
        HashSet<string>? exts = p?.Extensions is { Length: > 0 }
            ? new(p.Extensions.Where(e => !string.IsNullOrWhiteSpace(e)), StringComparer.OrdinalIgnoreCase)
            : (!string.IsNullOrWhiteSpace(p?.Extension)
                ? new(StringComparer.OrdinalIgnoreCase) { p.Extension }
                : null);

        var searchResults = await SearchServices.Search(
            sType,
            query,
            customPath: string.IsNullOrWhiteSpace(p?.Path) ? null : p.Path,
            maxResult: 10,
            maxLimit: maxDepth,
            extensions: exts
        );

        return new CommandResponse
        {
            Cmd = rawCmd,
            Msg = $"Found {searchResults.Count} items",
            TerminalOutput = JsonSerializer.Serialize(searchResults, WebSocketClientService._jsonOptions),
            IsSuccess = searchResults.Count > 0,
            ExitCode = 0
        };
    }
    private static async Task<CommandResponse?> HandleTerminalAsync(JsonNode? cmdNode, string rawCmd)
    {
        var paramNode = (cmdNode as JsonObject)?["param"];
        var cmdDto = ReadString(paramNode) is string cmdStr
            ? new RunCommandDto { Command = cmdStr }
            : paramNode is JsonObject
                ? paramNode.Deserialize<RunCommandDto>(WebSocketClientService._jsonOptions)
                : null;

        if (cmdDto == null || string.IsNullOrWhiteSpace(cmdDto.Command))
            cmdDto = cmdNode is JsonObject ? cmdNode.Deserialize<RunCommandDto>(WebSocketClientService._jsonOptions) : null;

        if (cmdDto == null || string.IsNullOrWhiteSpace(cmdDto.Command))
            return new CommandResponse { Cmd = rawCmd, Msg = "Command is required", TerminalError = "Command is required", IsSuccess = false, ExitCode = 1 };

        return await ExecuteServices.RunAsync(cmdDto);
    }
    private enum FileOptions
    {
        Read,
        Write,
        Edit
    }
    private static readonly JsonSerializerOptions _fileToolJsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        Converters = { new JsonStringEnumConverter() }
    };
    private static async Task<CommandResponse?> HandleReadFileAsync(JsonNode? cmdNode, string rawCmd)
    {
        var cmdObj = cmdNode as JsonObject;
        var paramObj = cmdObj?["param"] as JsonObject ?? cmdObj;

        string filePath = ReadString(paramObj?["filePath"]) ?? ReadString(paramObj?["path"]) ?? "";
        string? fileType = ReadString(paramObj?["fileType"]);
        int startLine = paramObj?["startLine"]?.GetValue<int>() ?? 1;
        int endLine = paramObj?["endLine"]?.GetValue<int>() ?? 200;

        string result = await FileService.ReadFileAsync(filePath, fileType, startLine, endLine);
        bool isError = result.StartsWith("Error:", StringComparison.Ordinal);

        return new CommandResponse
        {
            Cmd = rawCmd,
            Msg = isError ? result : $"Read {filePath}",
            TerminalOutput = isError ? "" : result,
            TerminalError = isError ? result : "",
            IsSuccess = !isError,
            ExitCode = isError ? 1 : 0
        };
    }
    private static async Task<CommandResponse?> HandleWriteFileAsync(JsonNode? cmdNode, string rawCmd)
    {
        var cmdObj = cmdNode as JsonObject;
        var paramObj = cmdObj?["param"] as JsonObject;
        var filesNode = paramObj?["files"] ?? cmdObj?["files"];

        FileService.WriteFileRequest[]? files = filesNode is JsonArray
            ? filesNode.Deserialize<FileService.WriteFileRequest[]>(_fileToolJsonOptions)
            : null;

        if (files == null || files.Length == 0)
        {
            return new CommandResponse
            {
                Cmd = rawCmd,
                Msg = "files array is required",
                TerminalError = "files array is required",
                IsSuccess = false,
                ExitCode = 1
            };
        }

        var results = await FileService.WriteFileContentAsync(files);
        bool allSuccess = results.All(r => r.success);

        return new CommandResponse
        {
            Cmd = rawCmd,
            Msg = allSuccess
                ? $"Processed {results.Count} file(s)"
                : $"Completed with errors ({results.Count(r => r.success)}/{results.Count} succeeded)",
            TerminalOutput = JsonSerializer.Serialize(results, _fileToolJsonOptions),
            TerminalError = allSuccess ? "" : string.Join("; ", results.Where(r => !r.success).Select(r => $"{r.filePath}: {r.msg}")),
            IsSuccess = allSuccess,
            ExitCode = allSuccess ? 0 : 1
        };
    }
    private static async Task<CommandResponse?> HandleGrepSearchAsync(JsonNode? cmdNode, string rawCmd)
    {
        var cmdObj = cmdNode as JsonObject;
        var paramObj = cmdObj?["param"] as JsonObject ?? cmdObj;

        string path = ReadString(paramObj?["path"]) ?? "";
        string query = ReadString(paramObj?["query"]) ?? "";
        bool isRegex = paramObj?["isRegex"] is JsonValue regexVal && regexVal.TryGetValue(out bool r) && r;
        bool caseSensitive = paramObj?["caseSensitive"] is JsonValue caseVal && caseVal.TryGetValue(out bool c) && c;
        int maxResults = paramObj?["maxResults"] is JsonValue maxVal && maxVal.TryGetValue(out int m) ? m : 50;
        string[]? extensions = paramObj?["extensions"] is JsonArray arr
            ? [.. arr.Select(ReadString).Where(s => !string.IsNullOrWhiteSpace(s)).Select(s => s!)]
            : null;

        var (success, output, count) = await FileService.GrepSearchAsync(
            path, query, isRegex, caseSensitive, maxResults, extensions);

        return new CommandResponse
        {
            Cmd = rawCmd,
            Msg = success ? $"Found {count} match(es)" : output,
            TerminalOutput = success ? output : "",
            TerminalError = success ? "" : output,
            IsSuccess = success,
            ExitCode = success ? 0 : 1
        };
    }
}