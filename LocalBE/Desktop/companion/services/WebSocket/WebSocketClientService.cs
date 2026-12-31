namespace Nexus.Agent.Services.Websocket;

using Nexus.Agent.Models;

using System.Net.WebSockets;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Hosting;
using System.Text.Json.Nodes;
using Nexus.Agent.Services.Websocket.Helpers;
using Nexus.Agent.Services.Tools.Tasks;
using System.Collections.Concurrent;
using System.Text.Json.Serialization;

public class WebSocketClientService : BackgroundService
{
    internal static string GetBackendWsUrl() =>
       Environment.GetEnvironmentVariable("NEXUS_BACKEND_URL")
       ?? (Environment.GetEnvironmentVariable("NEXUS_ENV") == "local" ||
        #if DEBUG
            true
        #else
            false   
        #endif
   ? "ws://localhost:3100" : "wss://nexuspcai-backend.onrender.com");

    private readonly string _backendurl = GetBackendWsUrl();
    internal static readonly JsonSerializerOptions _jsonOptions =
        new() 
        { 
            PropertyNameCaseInsensitive = true,
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            DefaultIgnoreCondition= JsonIgnoreCondition.WhenWritingNull,
        };
    private static ClientWebSocket? _activeWs;
    private static readonly ConcurrentDictionary<string, TaskCompletionSource<string>> _pendingUnlocks = new();

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        Console.WriteLine("Websocket client service started");
        bool loggedOffline = false;
        while (!stoppingToken.IsCancellationRequested)
        {
            CancellationTokenSource? connCts = null;
            try
            {
                using var ws = new ClientWebSocket();
                connCts = CancellationTokenSource.CreateLinkedTokenSource(stoppingToken);
                var connToken = connCts.Token;

                ws.Options.KeepAliveInterval = TimeSpan.FromSeconds(15);
                _activeWs = ws;

                if (!loggedOffline)
                    Console.WriteLine("[WS] Connecting to Cloud Backend...");
                await ws.ConnectAsync(new Uri(_backendurl), connToken);
                DeviceStateManager.IsConnectedToBackend = true;
                loggedOffline = false;
                _ = ProcessHandler.PushStatusAsync();

                var heartBeatTask = Task.Run(async () =>
                {
                    while (!connToken.IsCancellationRequested)
                    {
                        try
                        {
                            if (ws.State != WebSocketState.Open) break;
                            await Task.Delay(10000, connToken);
                            if (ws.State == WebSocketState.Open)
                            {
                                await SendJsonAsync(ws, new { type = "ping", service = DeviceStateManager.IsServiceEnabled }, connToken);
                            }
                        }
                        catch { break; }
                    }
                }, connToken);

                var tokenState = TokenService.LoadState();
                if (tokenState is { IsPaired: false })
                {
                    Console.WriteLine("[WS] Found pending offline unpair. Syncing with Cloud...");
                    bool flushed = await AuthClient.FlushPendingUnpairAsync();
                    if (!flushed)
                    {
                        await Task.Delay(5000, connToken);
                        continue;
                    }
                }
                else if (tokenState is { IsPaired: true } && !string.IsNullOrEmpty(tokenState.Token))
                {
                    Console.WriteLine("[WS] Found saved device token. Authenticating...");
                    await SendJsonAsync(ws, new
                    {
                        type = "auth",
                        token = tokenState.Token,
                        ipAddress = DeviceStateManager.GetLocalIpAddress(),
                        service = DeviceStateManager.IsServiceEnabled
                    }, connToken);
                    await SendJsonAsync(ws, new
                    {
                        type = "device_status",
                        service = DeviceStateManager.IsServiceEnabled,
                        ipAddress = DeviceStateManager.GetLocalIpAddress()
                    }, connToken);
                    Console.WriteLine($"[WS] Broadcasted device_status (IP: {DeviceStateManager.GetLocalIpAddress()})");
                }
                Console.WriteLine("[WS] Connected to Cloud Backend!");
                await ReceiveLoopAsync(ws, connToken);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                bool wasConnected = DeviceStateManager.IsConnectedToBackend;
                DeviceStateManager.IsConnectedToBackend = false;
                _activeWs = null;
                if (wasConnected)
                    _ = ProcessHandler.PushStatusAsync();
                if (!loggedOffline)
                {
                    Console.WriteLine($"[WS] Backend offline ({ex.Message}). Retrying every 5s...");
                    loggedOffline = true;
                }
                await Task.Delay(5000, stoppingToken);
            }
            finally
            {
                bool wasConnected = DeviceStateManager.IsConnectedToBackend;
                DeviceStateManager.IsConnectedToBackend = false;
                _activeWs = null;
                if (wasConnected)
                    _ = ProcessHandler.PushStatusAsync();
                connCts?.Cancel();
                connCts?.Dispose();
            }
        }
    }

    private static readonly SemaphoreSlim _sendLock = new(1, 1);
    private static async Task<bool> SendJsonAsync(ClientWebSocket ws, object payload, CancellationToken ct)
    {
        if (ws.State != WebSocketState.Open) return false;
        string jsonStr = JsonSerializer.Serialize(payload, _jsonOptions);
        byte[] bytes = Encoding.UTF8.GetBytes(jsonStr);
        try
        {
            await _sendLock.WaitAsync(ct);
            if (ws.State == WebSocketState.Open)
            {
                await ws.SendAsync(new ArraySegment<byte>(bytes), WebSocketMessageType.Text, true, ct);
                return true;
            }
            return false;
        }
        catch
        {
            return false;
        }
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
            using var ms = new MemoryStream();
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
            string rawCmd = raw;

            try
            {
                var json = JsonNode.Parse(raw);
                requestId = json?["requestId"]?.GetValue<string>();
                rawCmd = json?["cmd"]?.ToJsonString() ?? raw;
                string? type = json?["type"]?.GetValue<string>();

                if (type == "PairingSuccess")
                {
                    await AuthClient.HandlePairingSuccessAsync(json, ct);
                    continue;
                }
                else if (type == "PairingFailed")
                {
                    await AuthClient.HandlePairingFailed(json);
                    continue;
                }
                else if (type == "RevokeResponse")
                {
                    AuthClient.HandleRevokeResponse();
                    continue;
                }
                else if (type == "kill_task")
                {
                    _ = TaskService.HandleKillTask(json);
                    continue;
                }
                else if (type == "tool_permissions")
                {
                    var tools = json?["disabledTools"]?.AsArray()
                        .Select(n => n?.GetValue<string>())
                        .Where(s => !string.IsNullOrWhiteSpace(s))
                        .Select(s => s!) ?? Enumerable.Empty<string>();
                    DeviceStateManager.SetDisabledTools(tools);
                    _ = ProcessHandler.PushStatusAsync();
                    continue;
                }
                else if (type == "RunCMD")
                {
                    _ = Task.Run(() => CommandCenter.HandleRunCmdAsync(json));
                }
                else if(type == "sudo_status")
                {
                // JSON: {
                //   "type": "sudo_status",
                //   "sudo_state": {
                //     "deviceId": "d492bd1c-78dd-4c39-adf3-d3d7c99a3b6c",
                //     "isUnlocked": false,
                //     "remainingSeconds": 0,
                //     "expiresAt": null
                //   }
                // }

                // Destructering the JSON node
                    DeviceStateManager.SudoStatus? status = json?["sudo_state"]?.Deserialize<DeviceStateManager.SudoStatus>(DeviceStateManager.sudoStateJsonOptions);
                    if(status == null) continue;
                    DeviceStateManager.SetSudoStatus(status);
                    _ = ProcessHandler.PushStatusAsync();
                }
                else if (type == "unlock_response")
                {
                    if (!string.IsNullOrEmpty(requestId) && _pendingUnlocks.TryRemove(requestId, out var tcs))
                    {
                        tcs.TrySetResult(raw);
                    }
                    continue;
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

    public static async Task<string> SendUnlockRequestAsync(string pin, int timeoutMs = 10000)
    {
        if (_activeWs == null || _activeWs.State != WebSocketState.Open)
        {
            return JsonSerializer.Serialize(new { success = false, msg = "Not connected to Nexus Cloud." });
        }

        string requestId = Guid.NewGuid().ToString("N");
        var tcs = new TaskCompletionSource<string>(TaskCreationOptions.RunContinuationsAsynchronously);
        _pendingUnlocks[requestId] = tcs;

        try
        {
            bool sent = await SendJsonAsync(_activeWs, new
            {
                type = "unlock_device",
                requestId,
                pin
            }, CancellationToken.None);

            if (!sent)
            {
                return JsonSerializer.Serialize(new { success = false, msg = "Failed to reach Nexus Cloud." });
            }

            var completed = await Task.WhenAny(tcs.Task, Task.Delay(timeoutMs));
            if (completed != tcs.Task)
            {
                return JsonSerializer.Serialize(new { success = false, msg = "Unlock request timed out. Check your internet connection." });
            }

            return await tcs.Task;
        }
        finally
        {
            _pendingUnlocks.TryRemove(requestId, out _);
        }
    }

    public static async Task<bool> BroadcastEventAsync(object payload, CancellationToken ct = default)
    {
        if (_activeWs != null && _activeWs.State == WebSocketState.Open)
        {
            return await SendJsonAsync(_activeWs, payload, ct);
        }
        return false;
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
}
