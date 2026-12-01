using System;
using System.Collections.Generic;
using System.IO;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.IO.Pipes;
using System.Security.AccessControl;
using System.Security.Principal;
using Nexus.Agent.Services.Websocket;
namespace Nexus.Agent.Services;

public static class ProcessHandler
{
    private static readonly string ConfigDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Nexus");
    private static readonly string TokenFilePath = Path.Combine(ConfigDir, "deviceToken.json");

    public static bool CheckIsPaired()
    {
        try
        {
            if (!File.Exists(TokenFilePath)) return false;
            string content = File.ReadAllText(TokenFilePath);
            var node = JsonNode.Parse(content);
            string? token = node?["token"]?.GetValue<string>();
            return !string.IsNullOrWhiteSpace(token);
        }
        catch
        {
            return false;
        }
    }

    static Dictionary<string, Func<string, Task<string>>> handleFunctions = new();
    public static void SeedHandleFunctions()
    {
        handleFunctions["PING"] = async (_) => await Task.FromResult("PONG");
        handleFunctions["SEND_CODE"] = async (code) =>
{
    DeviceStateManager.PairingError = "";
    await WebSocketClientService.SendPairingInitAsync(code);

    // Wait up to 4 seconds for cloud to reply
    for (int i = 0; i < 40; i++)
    {
        await Task.Delay(100);
        if (CheckIsPaired())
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
        handleFunctions["TOGGLE_SERVICE"] = async (_) =>
       {
           DeviceStateManager.IsServiceEnabled = !DeviceStateManager.IsServiceEnabled;
           await WebSocketClientService.BroadcastStatusAsync(DeviceStateManager.IsServiceEnabled);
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

    }
    public static string GetStatusJson()
    {
        bool isPaired = CheckIsPaired();
        bool isCloud = DeviceStateManager.IsConnectedToBackend;

        return JsonSerializer.Serialize(new
        {
            success = true,
            deviceName = Environment.MachineName,
            isPaired,
            isCloudConnected = isCloud,
            ipAddress = DeviceStateManager.GetLocalIpAddress(),
            isServiceEnabled = DeviceStateManager.IsServiceEnabled
        });
    }

    public static async Task<string> Unpair()
    {
        try
        {
            await WebSocketClientService.SendRevokeAsync();
            DeviceStateManager.ClearPairingCode();
            return JsonSerializer.Serialize(new
            {
                success = true,
                isPaired = false,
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



    public static async Task StartAsync()
    {
        SeedHandleFunctions();
        Console.WriteLine("[Nexus Named Pipe] Server listening on \\\\.\\pipe\\NexusAgentPipe");

        var pipeSecurity = new PipeSecurity();
        pipeSecurity.AddAccessRule(new PipeAccessRule(
            new SecurityIdentifier(WellKnownSidType.WorldSid, null),
            PipeAccessRights.ReadWrite,
            AccessControlType.Allow));
        pipeSecurity.AddAccessRule(new PipeAccessRule(
            new SecurityIdentifier(WellKnownSidType.AuthenticatedUserSid, null),
            PipeAccessRights.ReadWrite,
            AccessControlType.Allow));
        pipeSecurity.AddAccessRule(new PipeAccessRule(
            new SecurityIdentifier(WellKnownSidType.BuiltinAdministratorsSid, null),
            PipeAccessRights.FullControl,
            AccessControlType.Allow));
        pipeSecurity.AddAccessRule(new PipeAccessRule(
            new SecurityIdentifier(WellKnownSidType.LocalSystemSid, null),
            PipeAccessRights.FullControl,
            AccessControlType.Allow));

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
                string? line = await reader.ReadLineAsync();
                while (line != null)
                {
                    var parts = line.Trim().Split(' ', 2);
                    string cmd = parts[0].ToUpperInvariant();
                    string arg = parts.Length > 1 ? parts[1].Trim() : "";

                    if (handleFunctions.TryGetValue(cmd, out var func))
                    {
                        string result = await func(arg);
                        writer.WriteLine(result);
                        pipe.Flush();

                    }
                    else
                    {
                        string errResult = JsonSerializer.Serialize(new { error = "Unknown command" });
                        writer.WriteLine(errResult);
                        pipe.Flush();
                        Console.WriteLine($"[Pipe] <- Unknown command: '{cmd}'");

                    }
                    line = await reader.ReadLineAsync();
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
