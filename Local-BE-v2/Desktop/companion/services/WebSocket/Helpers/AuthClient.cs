// All Authentication Request goes here like paring,revoke, etc..
using System.Text.Json.Nodes;
using Nexus.Agent.Services;
using Nexus.Agent.Services.Websocket;

namespace Nexus.Agent.Services.Websocket.Helpers;

public static class AuthClient
{

    public static async Task SendPairingInitAsync(string? code = null)
    {
        if (!DeviceStateManager.IsConnectedToBackend)
        {
            DeviceStateManager.PairingError = "Not connected to cloud Backend";
            return;
        }
        await WebSocketClientService.BroadcastEventAsync(new
        {
            type = "PairingInit",
            code,
            deviceName = Environment.MachineName
        });
    }
    public static async Task SendRevokeAsync()
    {
        string? token = TokenService.Load().data;
        if (DeviceStateManager.IsConnectedToBackend && !string.IsNullOrWhiteSpace(token))
        {
            await WebSocketClientService.BroadcastEventAsync(
                new { type = "revoke-device", }
            );
        }
        TokenService.Delete();
        DeviceStateManager.ClearPairingCode();
    }

    public static async Task HandlePairingSuccessAsync(JsonNode? json, CancellationToken ct = default)
    {
        string token = json?["token"]?.GetValue<string>() ?? "";
        if (string.IsNullOrWhiteSpace(token))
        {
            DeviceStateManager.PairingError = "Pairing token was missing from server.";
            return; // Return Early if the token is missing later we set error response to the cloud.
        }
        var saveRes = TokenService.Save(token);
        if (!saveRes.success)
        {
            DeviceStateManager.PairingError = saveRes.msg;
            Console.WriteLine($"[WS] Failed to save token: {saveRes.msg}");
            return;
        }
        DeviceStateManager.ClearPairingCode();
        Console.WriteLine("[WS] Paring confirmed and saved to disk!");
        string ip = DeviceStateManager.GetLocalIpAddress();
        await WebSocketClientService.BroadcastEventAsync(new
        {
            type = "device_status",
            service = DeviceStateManager.IsServiceEnabled,
            ipAddress = ip
        }, ct);
        Console.WriteLine($"[WS] Broadcasted device_status after pairing (IP: {ip})");
    }

    public static void HandlePairingFailed(JsonNode? json)
    {

        string errMsg = json?["message"]?.GetValue<string>() ?? "Pairing failed";
        Console.WriteLine($"[WS] Pairing failed: {errMsg}");
        DeviceStateManager.PairingError = errMsg;
        if (errMsg.Contains("Token", StringComparison.OrdinalIgnoreCase) ||
        errMsg.Contains("Revoked", StringComparison.OrdinalIgnoreCase))
        {
            TokenService.Delete();
        }
    }

    public static void HandleRevokeResponse()
    {
        Console.WriteLine("[WS] Device revoke confirmed by cloud backend");
        TokenService.Delete();
        DeviceStateManager.ClearPairingCode();
    }
}