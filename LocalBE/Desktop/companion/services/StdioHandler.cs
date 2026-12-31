using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.IO.Pipes;
using System.Security.AccessControl;
using System.Security.Principal;
using Nexus.Agent.Services.Websocket;
using Nexus.Agent.Services.Websocket.Helpers;
namespace Nexus.Agent.Services;

public static class ProcessHandler
{
    private static StreamWriter? _activewriter;

    private static readonly SemaphoreSlim _writeLock = new(1, 1);
    private static readonly JsonSerializerOptions _pipeJsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    // Send the Event to the Electron App through IPC
    public static async Task SendPipeEventAsync(string type, object? data = null)
    {
        var writer = _activewriter;
        if (writer == null) return;
        string json = JsonSerializer.Serialize(new { type, data }, _pipeJsonOptions);
        await _writeLock.WaitAsync();
        try
        {
            await writer.WriteLineAsync($"EVENT:{json}");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Cannot able to send the EVENT !\nError:  {ex.Message}");
        }
        finally
        {
            _writeLock.Release();
        }
    }
    static readonly Dictionary<string, Func<string, Task<string>>> handleFunctions = [];
    public static void SeedHandleFunctions()
    {
        handleFunctions["PING"] = async (_) => await Task.FromResult("PONG");
        handleFunctions["SEND_CODE"] = async (code) =>
    {
        DeviceStateManager.PairingError = "";
        await AuthClient.SendPairingInitAsync(code);

        // Wait up to 4 seconds for cloud to reply
        for (int i = 0; i < 40; i++)
        {
            await Task.Delay(100);
            if (DeviceStateManager.IsPaired)
            {
                return JsonSerializer.Serialize(new { success = true, message = "Machine paired successfully!" });
            }
            if (!string.IsNullOrEmpty(DeviceStateManager.PairingError))
            {
                return JsonSerializer.Serialize(new { success = false, message = DeviceStateManager.PairingError });
            }
        }

        return JsonSerializer.Serialize(new { success = false, message = "Pairing timed out. Please try again." });
    };

        handleFunctions["STATUS"] = (_) => Task.FromResult(GetStatusJson());

        handleFunctions["TOGGLE_SERVICE"] = async (arg) =>
       {
           DeviceStateManager.IsServiceEnabled = !DeviceStateManager.IsServiceEnabled;
           await WebSocketClientService.BroadcastStatusAsync(DeviceStateManager.IsServiceEnabled);
           _ = PushStatusAsync();
           return JsonSerializer.Serialize(new
           {
               success = true,
               isServiceEnabled = DeviceStateManager.IsServiceEnabled
           });
       };
        handleFunctions["UNPAIR"] = async (_) => await Unpair();
        handleFunctions["STOP"] = (cmd) =>
        {
            Task.Run(async () =>
            {
                await Task.Delay(200);
                Environment.Exit(0);
            });
            return Task.FromResult(JsonSerializer.Serialize(new { success = true, message = "Agent stopping..." }));
        };
        handleFunctions["LOCK_DEVICE"] = static async (cmd) =>
        {
            await WebSocketClientService.BroadcastEventAsync(new {type = "lock_device"});
            return JsonSerializer.Serialize(new { success = true });
        };
        handleFunctions["UNLOCK_DEVICE"] = static async (arg) =>
        {
            // Accepts either "<pin>" or "<requestId> <pin>" so the UI can cancel a pending unlock.
            string trimmed = arg.Trim();
            if (string.IsNullOrWhiteSpace(trimmed))
                return JsonSerializer.Serialize(new { success = false, msg = "PIN is required." });

            string? requestId = null;
            string pin = trimmed;
            int spaceIdx = trimmed.IndexOf(' ');
            if (spaceIdx > 0)
            {
                requestId = trimmed[..spaceIdx].Trim();
                pin = trimmed[(spaceIdx + 1)..].Trim();
            }

            if (string.IsNullOrWhiteSpace(pin))
                return JsonSerializer.Serialize(new { success = false, msg = "PIN is required." });

            return await WebSocketClientService.SendRequestAsync(new { type = "unlock_device", pin }, requestId);
        };
        handleFunctions["CANCEL_REQUEST"] = static (requestId) =>
        {
            WebSocketClientService.CancelRequest(requestId.Trim());
            return Task.FromResult(JsonSerializer.Serialize(new { success = true }));
        };

    }
    private static readonly string ServiceVersion =
        typeof(ProcessHandler).Assembly.GetName().Version?.ToString(3) ?? "0.0.0";

    private static object GetStatusObject()
    {
        var tokenState = TokenService.LoadState();
        bool isPaired = tokenState is { IsPaired: true };
        bool isPendingUnpair = tokenState is { IsPaired: false };
        bool isCloud = DeviceStateManager.IsConnectedToBackend;
        bool isAdmin = false;
        try
        {
            using var identity = WindowsIdentity.GetCurrent();
            isAdmin = new WindowsPrincipal(identity).IsInRole(WindowsBuiltInRole.Administrator);
        }
        catch { }

        return new
        {
            success = true,
            deviceName = Environment.MachineName,
            isPaired,
            isPendingUnpair,
            isCloudConnected = isCloud,
            ipAddress = DeviceStateManager.GetLocalIpAddress(),
            isServiceEnabled = DeviceStateManager.IsServiceEnabled,
            disabledTools = DeviceStateManager.GetDisabledTools(),
            sudoStatus = DeviceStateManager.GetSudoStatus(),
            isAdmin,
            serviceVersion = ServiceVersion
        };
    }

    public static string GetStatusJson() => JsonSerializer.Serialize(GetStatusObject(), _pipeJsonOptions);

    public static Task PushStatusAsync() => SendPipeEventAsync("STATUS_CHANGED", GetStatusObject());

    public static async Task<string> Unpair()
    {
        try
        {
            await AuthClient.SendRevokeAsync();
            DeviceStateManager.ClearPairingCode();
            _ = PushStatusAsync();
            var tokenState = TokenService.LoadState();
            return JsonSerializer.Serialize(new
            {
                success = true,
                isPaired = tokenState is { IsPaired: true },
                isPendingUnpair = tokenState is { IsPaired: false },
                deviceName = Environment.MachineName,
                isCloudConnected = DeviceStateManager.IsConnectedToBackend,
                ipAddress = DeviceStateManager.GetLocalIpAddress()
            });
        }
        catch (Exception ex)
        {
            return JsonSerializer.Serialize(new { success = false, error = ex.Message });
        }
    }
    private static readonly IdentityReference? CurrentUser = WindowsIdentity.GetCurrent().User;
    private static readonly List<PipeAccessRule> SecurityList =
    [   
        // Windows Administrator wrights while debugging through admin terminal or something like that
        new PipeAccessRule(
            new SecurityIdentifier(
                WellKnownSidType.BuiltinAdministratorsSid,
                null
                ),
            PipeAccessRights.FullControl,
            AccessControlType.Allow
            ),
        // Winsows OS Pipe backup key if ever get locked
        new PipeAccessRule(
            new SecurityIdentifier(
                WellKnownSidType.LocalSystemSid,
                null
                ),
            PipeAccessRights.FullControl,
            AccessControlType.Allow
            )
    ];

    public static async Task StartAsync()
    {
        SeedHandleFunctions();
        Console.WriteLine("[Nexus Named Pipe] Server listening on \\\\.\\pipe\\NexusAgentPipe");

        var pipeSecurity = new PipeSecurity();


        if (CurrentUser != null)
        {
            pipeSecurity.AddAccessRule(new PipeAccessRule(
                CurrentUser,
                PipeAccessRights.ReadWrite,
                AccessControlType.Allow));
        }
        // Adding security Parameters
        foreach (var item in SecurityList)
        {
            pipeSecurity.AddAccessRule(item);
        }

        while (true)
        {
            try
            {
                using var pipe = NamedPipeServerStreamAcl.Create(
                    "NexusAgentPipe",
                    PipeDirection.InOut,
                    NamedPipeServerStream.MaxAllowedServerInstances,
                    PipeTransmissionMode.Byte,
                    PipeOptions.Asynchronous,
                    0,
                    0,
                    pipeSecurity);
                await pipe.WaitForConnectionAsync();
                Console.WriteLine("[Nexus Named Pipe] Client connected.");

                using var reader = new StreamReader(pipe);
                using var writer = new StreamWriter(pipe) { AutoFlush = true };
                _activewriter = writer;
                _ = PushStatusAsync();
                try
                {
                    string? line = await reader.ReadLineAsync();
                    while (line != null)
                    {
                        var parts = line.Trim().Split(' ', 2);
                        string cmd = parts[0].ToUpperInvariant();
                        string arg = parts.Length > 1 ? parts[1].Trim() : "";
                        string payload =
                        handleFunctions.TryGetValue(cmd, out var func)
                                        ? await func(arg)
                                        : JsonSerializer.Serialize(new { error = "Unknown command" });
                        await _writeLock.WaitAsync();
                        try
                        {
                            writer.WriteLine(payload);
                            pipe.Flush();
                        }
                        finally
                        {
                            _writeLock.Release();
                        }
                        line = await reader.ReadLineAsync();
                    }
                }
                finally
                {
                    _activewriter = null;
                }
                Console.WriteLine("[Nexus Named Pipe] Client disconnected. Waiting for next connection...");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Nexus Named Pipe Error]: {ex.Message}");
                await Task.Delay(500);
            }
        }
    }
}
