namespace Nexus.Agent.Services;

using Nexus.Agent.Models;
using System.Net.WebSockets;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Hosting;
using System.Text.Json.Nodes;

public class WebSocketClientService : BackgroundService
{
    private readonly string _backendurl = Environment.GetEnvironmentVariable("NEXUS_BACKEND_URL")
        ?? (Environment.GetEnvironmentVariable("NEXUS_ENV") == "local" ||
#if DEBUG
            true
#else
            false
#endif
            ? "ws://localhost:3100" : "wss://nexuspcai-backend.onrender.com");
    private static readonly JsonSerializerOptions _jsonOptions = new() { PropertyNameCaseInsensitive = true, PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
    private static ClientWebSocket? _activeWs;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        Console.WriteLine("Websocket client service started");
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var ws = new ClientWebSocket();
                ws.Options.KeepAliveInterval = TimeSpan.FromSeconds(15);
                _activeWs = ws;
                Console.WriteLine("[WS] Connecting to Cloud Backend...");
                await ws.ConnectAsync(new Uri(_backendurl), stoppingToken);
                DeviceStateManager.IsConnectedToBackend = true;
                var heartBeatTask = Task.Run(async () =>
                {
                    while (!stoppingToken.IsCancellationRequested && ws.State == WebSocketState.Open)
                    {
                        try
                        {
                            await Task.Delay(10000, stoppingToken);
                            if (ws.State == WebSocketState.Open)
                            {
                                await SendJsonAsync(ws, new { type = "ping", service = DeviceStateManager.IsServiceEnabled }, stoppingToken);
                            }
                        }
                        catch { break; }
                    }
                }, stoppingToken);

                string? token = await LoadDeviceTokenAsync();
                if (!string.IsNullOrEmpty(token))
                {
                    Console.WriteLine("[WS] Found saved device token. Authenticating...");
                    await SendJsonAsync(ws, new
                    {
                        type = "auth",
                        token,
                        ipAddress = DeviceStateManager.GetLocalIpAddress(),
                        service = DeviceStateManager.IsServiceEnabled
                    }, stoppingToken);
                    await SendJsonAsync(ws, new
                    {
                        type = "device_status",
                        service = DeviceStateManager.IsServiceEnabled,
                        ipAddress = DeviceStateManager.GetLocalIpAddress()
                    }, stoppingToken);
                    Console.WriteLine($"[WS] Broadcasted device_status (IP: {DeviceStateManager.GetLocalIpAddress()})");
                }
                Console.WriteLine("[WS] Connected to Cloud Backend!");
                await ReceiveLoopAsync(ws, stoppingToken);

            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                DeviceStateManager.IsConnectedToBackend = false;
                _activeWs = null;
                Console.WriteLine($"[WS] Backend offline ({ex.Message}). Retrying in 5s...");
                await Task.Delay(5000, stoppingToken);
            }
            finally
            {
                DeviceStateManager.IsConnectedToBackend = false;
                _activeWs = null;
            }
        }
    }
    private static readonly SemaphoreSlim _sendLock = new(1, 1);
    private static async Task SendJsonAsync(ClientWebSocket ws, object payload, CancellationToken ct)
    {
        if (ws.State != WebSocketState.Open) return;
        string jsonStr = JsonSerializer.Serialize(payload, _jsonOptions);
        byte[] bytes = Encoding.UTF8.GetBytes(jsonStr);
        try
        {
            await _sendLock.WaitAsync(ct);
            if (ws.State == WebSocketState.Open)
            {
                await ws.SendAsync(new ArraySegment<byte>(bytes), WebSocketMessageType.Text, true, ct);
            }
        }
        catch { }
        finally
        {
            try { _sendLock.Release(); } catch { }
        }
    }
    private static async Task ReceiveLoopAsync(ClientWebSocket ws, CancellationToken ct)
    {
        var buffer = new byte[1024 * 32];

        while (ws.State == WebSocketState.Open && !ct.IsCancellationRequested)
        {
            var ms = new MemoryStream();
            WebSocketReceiveResult result;
            do
            {
                result = await ws.ReceiveAsync(new ArraySegment<byte>(buffer), ct);
                if (result.MessageType == WebSocketMessageType.Close) return;
                ms.Write(buffer, 0, result.Count);
            } while (!result.EndOfMessage);

            string raw = Encoding.UTF8.GetString(ms.ToArray());
            if (string.IsNullOrWhiteSpace(raw)) continue;
            string? requestId = null;
            string rawCmd = "";
            try
            {
                var json = JsonNode.Parse(raw);
                string? type = json?["type"]?.GetValue<string>();
                if (type == "PairingSuccess")
                {
                    string? newToken = json?["token"]?.GetValue<string>() ?? json?["deviceToken"]?.GetValue<string>();
                    if (!string.IsNullOrEmpty(newToken))
                    {
                        await SaveDeviceTokenAsync(newToken);
                        DeviceStateManager.ClearPairingCode();
                        DeviceStateManager.PairingError = "";
                        Console.WriteLine("[WS] Pairing confirmed and saved to disk!");
                        await SendJsonAsync(ws, new
                        {
                            type = "device_status",
                            service = DeviceStateManager.IsServiceEnabled,
                            ipAddress = DeviceStateManager.GetLocalIpAddress()
                        }, ct);
                        Console.WriteLine($"[WS] Broadcasted device_status after pairing (IP: {DeviceStateManager.GetLocalIpAddress()})");
                    }
                }
                else if (type == "PairingFailed")
                {
                    string errMsg = json?["message"]?.GetValue<string>() ?? "Pairing failed";
                    Console.WriteLine($"[WS] Pairing failed: {errMsg}");
                    DeviceStateManager.PairingError = errMsg;
                }

                else if (type == "RevokeResponse")
                {
                    Console.WriteLine("[WS] Device revoke confirmed by cloud backend");
                    await SaveDeviceTokenAsync("");
                    DeviceStateManager.ClearPairingCode();
                }
                else if (type == "kill_task")
                {
                    string? targetTaskId = json?["taskId"]?.GetValue<string>();
                    int? targetPid = json?["pid"]?.GetValue<int>();

                    bool killed = false;
                    if (!string.IsNullOrEmpty(targetTaskId))
                    {
                        killed = ExecuteServices.KillTask(targetTaskId);
                        if (killed)
                        {
                            Console.WriteLine($"[WS]  Killed background task by TaskId: {targetTaskId}");
                        }
                    }
                    if (targetPid.HasValue && ProcessLauncher.ActiveProcess.TryRemove(targetPid.Value, out var pProc))
                    {
                        try { pProc.Kill(entireProcessTree: true); } catch { }
                        pProc.Dispose();
                        killed = true;
                        Console.WriteLine($"[WS]  Killed background task by PID: {targetPid.Value}");
                    }
                    if (targetPid.HasValue && !killed)
                    {
                        try
                        {
                            var proc = System.Diagnostics.Process.GetProcessById(targetPid.Value);
                            proc.Kill(entireProcessTree: true);
                            proc.Dispose();
                            Console.WriteLine($"[WS]  Killed OS process tree by PID: {targetPid.Value}");
                        }
                        catch (Exception ex)
                        {
                            Console.WriteLine($"[WS] Note: Process {targetPid.Value} already exited ({ex.Message})");
                        }
                    }
                }

                // Command Processing...
                var cmdNode = json?["cmd"];
                if (cmdNode is JsonValue val && val.TryGetValue(out string? rawStr))
                {
                    try
                    {
                        cmdNode = JsonNode.Parse(rawStr) ?? cmdNode;
                    }
                    catch { }
                }
                string action = (cmdNode as JsonObject)?["action"]?.GetValue<string>()?.ToLowerInvariant() ?? "";
                rawCmd = cmdNode?.ToJsonString() ?? "";
                CommandResponse? response = null;
                requestId = json?["requestId"]?.GetValue<string>();

                if (string.IsNullOrEmpty(requestId) || cmdNode == null) continue;

                Console.WriteLine($"[WS] Received RunCMD request: {requestId}");
                if (type == "RunCMD")
                {
                    if (!DeviceStateManager.IsServiceEnabled)
                    {
                        var disabledResponse = new CommandResponse
                        {
                            Cmd = rawCmd,
                            Msg = "Command execution is disabled on this device.",
                            TerminalOutput = "Execution failed as user stopped the service to execute commands.",
                            TerminalError = "Command execution disabled",
                            IsSuccess = false,
                            ExitCode = 1
                        };
                        var disabledPayload = new
                        {
                            type = "cmd_response",
                            requestId,
                            cmdResponse = disabledResponse
                        };
                        await SendJsonAsync(ws, disabledPayload, ct);
                        continue;
                    }

                    switch (action)
                    {
                        case "system_info":
                            string infoJson = SystemInfoService.GetSystemInfoJson();
                            response = new CommandResponse
                            {
                                Cmd = rawCmd,
                                Msg = "System info retrieved",
                                TerminalOutput = infoJson,
                                IsSuccess = true,
                                ExitCode = 0
                            };
                            break;
                        case "capture_screen":
                            var (success, base64, msg) = CaptureScreenShots.CaptureScreen();
                            response = new CommandResponse
                            {
                                Cmd = rawCmd,
                                Msg = success ? "Screenshot Captured" : msg,
                                TerminalOutput = success ? "ScreenShot Captured" : "",
                                TerminalError = success ? "" : msg,
                                IsSuccess = success,
                                ExitCode = success ? 0 : 1,
                                ImageBase64 = success ? base64 : null
                            };
                            break;
                        case "search":
                            var searchParam = cmdNode["param"];
                            bool isDeepSearch = searchParam?["isDeepSearch"]?.GetValue<bool>() ?? false;
                            int maxDepth = isDeepSearch ? 8 : 4;

                            string query = searchParam?["expected_name"]?.GetValue<string>() ?? searchParam?["name"]?.GetValue<string>() ?? "";
                            string customPath = searchParam?["path"]?.GetValue<string>() ?? "";
                            string typeStr = searchParam?["type"]?.GetValue<string>()?.ToLowerInvariant() ?? "both";
                            SearchType sType = typeStr switch
                            {
                                "folder" => SearchType.Folder,
                                "file" => SearchType.File,
                                _ => SearchType.Both
                            };

                            HashSet<string>? exts = null;
                            if (searchParam?["extensions"] is JsonArray extArr)
                            {
                                exts = new HashSet<string>(
                                    extArr.Select(e => e?.ToString() ?? "").Where(e => !string.IsNullOrWhiteSpace(e)),
                                    StringComparer.OrdinalIgnoreCase
                                );
                            }
                            else if (searchParam?["extension"]?.GetValue<string>() is string singleExt && !string.IsNullOrWhiteSpace(singleExt))
                            {
                                exts = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { singleExt };
                            }

                            var searchResults = await SearchServices.Search(
                                sType,
                                query,
                                string.IsNullOrWhiteSpace(customPath) ? null : customPath,
                                maxResult: 10,
                                maxLimit: maxDepth,
                                null,
                                null,
                                exts
                            );
                            response = new CommandResponse
                            {
                                Cmd = rawCmd,
                                Msg = $"Found {searchResults.Count} items",
                                TerminalOutput = JsonSerializer.Serialize(searchResults, _jsonOptions),
                                IsSuccess = searchResults.Count > 0,
                                ExitCode = 0
                            };

                            break;
                        case "search_app":
                            var appParam = cmdNode?["param"];
                            string appName = appParam?["name"]?.GetValue<string>()
                                          ?? appParam?["appName"]?.GetValue<string>()
                                          ?? "";
                            string? appExt = appParam?["extension"]?.GetValue<string>();
                            var appResults = await SearchServices.SearchApp(appName, 15, appExt);
                            response = new CommandResponse
                            {
                                Cmd = rawCmd,
                                Msg = $"Found {appResults.Count} apps",
                                TerminalOutput = JsonSerializer.Serialize(appResults, _jsonOptions),
                                IsSuccess = appResults.Count > 0,
                                ExitCode = 0
                            };
                            break;
                        case "launch_app":
                        case "start_app":
                            var targetApp = cmdNode?["param"]?["application"] ?? cmdNode?["param"]?["path"] ?? cmdNode?["application"] ?? cmdNode?["param"];
                            var targetArgs = cmdNode?["param"]?["arguments"]?.ToString() ?? cmdNode?["param"]?["args"]?.ToString() ?? cmdNode?["arguments"]?.ToString() ?? cmdNode?["args"]?.ToString();
                            if (string.IsNullOrWhiteSpace(targetApp?.ToString()))
                            {
                                response = new CommandResponse { Cmd = rawCmd, Msg = "Application name is required", TerminalOutput = "Application name is required", IsSuccess = false, ExitCode = 1 };
                                break;
                            }
                            var app = targetApp.ToString().Trim();
                            response = await ExecuteServices.StartApplication(new StartAppDto { Application = app, Arguments = targetArgs });
                            break;
                        case "get_running_tasks":
                        case "list_tasks":
                            var liveTasks = ExecuteServices.ActiveTasks.Select(kvp => new
                            {
                                taskId = kvp.Key,
                                pid = kvp.Value.Pid,
                                cmd = ExecuteServices.TaskMetadata.TryGetValue(kvp.Key, out var meta) ? meta.Cmd : "",
                                goal = ExecuteServices.TaskMetadata.TryGetValue(kvp.Key, out var meta2) ? meta2.Goal : "No Goal Defined",
                                isRunning = true,
                                status = "running",
                                exitCode = (int?)null
                            }).ToList();

                            var recentTasks = ExecuteServices.FinishedTasks.Values.Select(f => new
                            {
                                taskId = f.TaskId,
                                pid = f.Pid,
                                cmd = f.Cmd,
                                goal = f.Goal,
                                isRunning = false,
                                status = f.Status,
                                exitCode = f.ExitCode
                            }).ToList();

                            var allTasks = liveTasks.Concat(recentTasks).ToList();

                            response = new CommandResponse
                            {
                                Cmd = rawCmd,
                                Msg = $"Found {liveTasks.Count} active task(s) and {recentTasks.Count} recent task(s).",
                                TerminalOutput = JsonSerializer.Serialize(allTasks, _jsonOptions),
                                IsSuccess = true,
                                ExitCode = 0
                            };
                            break;
                        case "peek_task":
                        case "task_logs":
                            var peekParam = cmdNode["param"];
                            string targetTaskId = peekParam?["taskId"]?.GetValue<string>() ?? peekParam?["task_id"]?.GetValue<string>() ?? "";
                            int limit = peekParam?["last_lines"]?.GetValue<int>() ?? 50;
                            response = ExecuteServices.PeekTask(targetTaskId, limit);
                            break;
                        case "task_input":
                        case "send_task_input":
                            var inputParam = cmdNode?["param"] as JsonObject;
                            string inTaskId = inputParam?["taskId"] is JsonValue tidVal && tidVal.TryGetValue(out string? sTid) ? sTid
                                            : inputParam?["task_id"] is JsonValue tidVal2 && tidVal2.TryGetValue(out string? sTid2) ? sTid2
                                            : "";
                            string? inText = inputParam?["input"] is JsonValue inVal && inVal.TryGetValue(out string? sIn) ? sIn
                                           : inputParam?["inputText"] is JsonValue inVal2 && inVal2.TryGetValue(out string? sIn2) ? sIn2
                                           : null;
                            string? inKey = inputParam?["key"] is JsonValue keyVal && keyVal.TryGetValue(out string? sKey) ? sKey : null;
                            bool isRaw = inputParam?["isRaw"] is JsonValue rawVal && rawVal.TryGetValue(out bool bRaw) && bRaw;
                            try
                            {
                                if (string.IsNullOrWhiteSpace(inTaskId))
                                {
                                    throw new ArgumentException("taskId is required.");
                                }
                                await ExecuteServices.SendTaskInput(inTaskId, inText, isRaw, inKey);
                                await Task.Delay(350);
                                var afterPeek = ExecuteServices.PeekTask(inTaskId, 50);
                                response = new CommandResponse
                                {
                                    Cmd = rawCmd,
                                    TaskId = inTaskId,
                                    Msg = !string.IsNullOrWhiteSpace(inKey)
                                        ? $"Sent key '{inKey}' to task '{inTaskId}'. ({afterPeek.Msg})"
                                        : $"Sent input to task '{inTaskId}'. ({afterPeek.Msg})",
                                    TerminalOutput = afterPeek.TerminalOutput,
                                    TerminalError = afterPeek.TerminalError,
                                    IsSuccess = true,
                                    ExitCode = 0,
                                    Pid = afterPeek.Pid
                                };
                            }
                            catch (Exception ex)
                            {
                                response = new CommandResponse
                                {
                                    Cmd = rawCmd,
                                    TaskId = inTaskId,
                                    Msg = $"Failed to send input: {ex.Message}",
                                    TerminalError = ex.Message,
                                    IsSuccess = false,
                                    ExitCode = 1
                                };
                            }
                            break;
                        case "terminal":
                        case "in_built":
                        default:
                            RunCommandDto? cmdDto = null;
                            var inBuiltParam = cmdNode?["param"];

                            if (inBuiltParam is JsonValue pVal && pVal.TryGetValue(out string? cmdStr))
                            {
                                cmdDto = new RunCommandDto { Command = cmdStr };
                            }
                            else if (inBuiltParam != null)
                            {
                                cmdDto = inBuiltParam.Deserialize<RunCommandDto>(_jsonOptions);
                            }

                            if (cmdDto == null || string.IsNullOrWhiteSpace(cmdDto.Command))
                            {
                                cmdDto = cmdNode?.Deserialize<RunCommandDto>(_jsonOptions);
                            }

                            if (cmdDto == null || string.IsNullOrWhiteSpace(cmdDto.Command)) continue;

                            response = await ExecuteServices.RunAsync(cmdDto);
                            break;
                    }

                    if (response != null)
                    {
                        var payload = new
                        {
                            type = "cmd_response",
                            requestId,
                            cmdResponse = response
                        };
                        await SendJsonAsync(ws, payload, ct);
                        Console.WriteLine($"[WS] Sent cmd_response for {requestId} (Success: {response.IsSuccess})");
                    }
                }

            }
            catch (Exception ex)
            {
                Console.WriteLine($"[WS] Error processing message: {ex}");
                if (!string.IsNullOrEmpty(requestId))
                {
                    _ = SendJsonAsync(ws, new
                    {
                        type = "cmd_response",
                        requestId,
                        cmdResponse = new CommandResponse
                        {
                            Cmd = rawCmd,
                            Msg = $"Local agent error: {ex.Message}",
                            TerminalError = ex.Message,
                            IsSuccess = false,
                            ExitCode = 1
                        }
                    }, ct);
                }
            }
        }
    }
    public static async Task BroadcastEventAsync(object payload, CancellationToken ct = default)
    {
        if (_activeWs != null && _activeWs.State == WebSocketState.Open)
        {
            await SendJsonAsync(_activeWs, payload, ct);
        }
    }
    private static readonly string ConfigDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Nexus");
    private static readonly string TokenFilePath = Path.Combine(ConfigDir, "deviceToken.json");
    private static async Task<string?> LoadDeviceTokenAsync()
    {
        try
        {
            if (!File.Exists(TokenFilePath)) return null;
            string content = await File.ReadAllTextAsync(TokenFilePath);
            var node = JsonNode.Parse(content);
            return node?["token"]?.GetValue<string>();
        }

        catch { return null; }
    }
    private static async Task SaveDeviceTokenAsync(string token)
    {
        try
        {
            Directory.CreateDirectory(ConfigDir);
            string content = JsonSerializer.Serialize(new { token });
            await File.WriteAllTextAsync(TokenFilePath, content);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[WS] Failed to save device token: {ex.Message}");
        }
    }

    public static async Task BroadcastStatusAsync(bool isServiceEnabled)
    {
        if (_activeWs == null || _activeWs.State != WebSocketState.Open) return;
        await SendJsonAsync(_activeWs, new
        {
            type = "device_status",
            service = isServiceEnabled,
            ipAddress = DeviceStateManager.GetLocalIpAddress()
        }, CancellationToken.None);
        Console.WriteLine($"[WS] Broadcasted device_status (service={isServiceEnabled})");
    }

    public static async Task SendPairingInitAsync(string? code = null)
    {
        if (_activeWs == null || _activeWs.State != WebSocketState.Open) return;
        await SendJsonAsync(_activeWs, new { type = "PairingInit", code, deviceName = Environment.MachineName }, CancellationToken.None);
        Console.WriteLine($"[WS] Sent PairingInit with code: {code}");
    }

    public static async Task SendRevokeAsync()
    {
        await SetupServices.RevokeFromCloudAsync();
        string? token = await LoadDeviceTokenAsync();
        if (_activeWs != null && _activeWs.State == WebSocketState.Open && !string.IsNullOrEmpty(token))
        {
            await SendJsonAsync(_activeWs, new { type = "revoke-device", deviceToken = token }, CancellationToken.None);
            Console.WriteLine("[WS] Sent revoke-device to cloud backend");
        }
        await DeleteTokenAsync();
    }

    public static Task<string?> GetTokenAsync() => LoadDeviceTokenAsync();

    public static Task DeleteTokenAsync()
    {
        try
        {
            if (File.Exists(TokenFilePath))
            {
                File.Delete(TokenFilePath);
                Console.WriteLine("[WS] Deleted local device token file.");
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[WS] Failed to delete token file: {ex.Message}");
        }
        return Task.CompletedTask;
    }

}