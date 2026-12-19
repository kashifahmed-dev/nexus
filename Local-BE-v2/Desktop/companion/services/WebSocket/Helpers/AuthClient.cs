// All Authentication Request goes here like paring,revoke, etc..
using System.Net.Http.Headers;
using System.Text.Json.Nodes;
using Nexus.Agent.Services;
using Nexus.Agent.Services.Websocket;

namespace Nexus.Agent.Services.Websocket.Helpers;

public static class AuthClient
{
    private static async Task<bool> RevokeTokenHttpAsync(string token)
    {
        try
        {
            string httpBase = WebSocketClientService.GetBackendWsUrl()
                .Replace("wss://", "https://", StringComparison.OrdinalIgnoreCase)
                .Replace("ws://", "http://", StringComparison.OrdinalIgnoreCase)
                .TrimEnd('/');

            using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(5) };
            using var req = new HttpRequestMessage(HttpMethod.Post, $"{httpBase}/api/devices/revoke-self");
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);

            var res = await http.SendAsync(req);
            return res.IsSuccessStatusCode || res.StatusCode == System.Net.HttpStatusCode.Unauthorized;
        }
        catch
        {
            return false;
        }
    }

    public static async Task<bool> UnpairOnUninstallAsync()
    {
        var state = TokenService.LoadState();
        if (state == null)
        {
            TokenService.Delete();
            return true;
        }

        // Works for both active pairings and pending offline revokes
        bool cloudConfirmed = await RevokeTokenHttpAsync(state.Token);
        TokenService.Delete();
        return cloudConfirmed;
    }

    public static async Task<bool> FlushPendingUnpairAsync()
    {
        var state = TokenService.LoadState();
        if (state == null || state.IsPaired) return true;

        bool confirmed = await RevokeTokenHttpAsync(state.Token);
        if (confirmed)
        {
            TokenService.DeleteIfTokenMatches(state.Token);
            DeviceStateManager.ClearPairingCode();
            _ = ProcessHandler.PushStatusAsync();
            Console.WriteLine("[WS] Pending offline unpair synced and cleared.");
        }
        return confirmed;
    }

    public static async Task SendPairingInitAsync(string? code = null)
    {
        if (DeviceStateManager.IsPendingUnpair)
        {
            DeviceStateManager.PairingError = "Finish pending unpair before pairing again.";
            return;
        }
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
        var state = TokenService.LoadState();
        if (state == null)
        {
            TokenService.Delete();
            DeviceStateManager.ClearPairingCode();
            return;
        }

        if (DeviceStateManager.IsConnectedToBackend)
        {
            bool sent = await WebSocketClientService.BroadcastEventAsync(
                new { type = "revoke-device" }
            );
            if (sent)
            {
                TokenService.DeleteIfTokenMatches(state.Token);
                DeviceStateManager.ClearPairingCode();
                return;
            }
        }

        // Offline: keep token encrypted with IsPaired=false so cloud revoke completes on reconnect
        TokenService.MarkPendingUnpair();
        DeviceStateManager.ClearPairingCode();
    }

    public static async Task HandlePairingSuccessAsync(JsonNode? json, CancellationToken ct = default)
    {
        string token = json?["token"]?.GetValue<string>() ?? "";
        if (string.IsNullOrWhiteSpace(token))
        {
            DeviceStateManager.PairingError = "Pairing token was missing from server.";
            return;
        }
        var saveRes = TokenService.Save(token, isPaired: true);
        if (!saveRes.success)
        {
            DeviceStateManager.PairingError = saveRes.msg;
            Console.WriteLine($"[WS] Failed to save token: {saveRes.msg}");
            return;
        }
        DeviceStateManager.ClearPairingCode();
        _ = ProcessHandler.PushStatusAsync();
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

    public static async Task HandlePairingFailed(JsonNode? json)
    {
        string errMsg = json?["message"]?.GetValue<string>() ?? "Pairing failed";
        Console.WriteLine($"[WS] Pairing failed: {errMsg}");
        await ProcessHandler.SendPipeEventAsync("ERROR", new { msg = errMsg ?? "Pairing with Cloud Failed Please Repair the Device from the Dashboard!" });
        DeviceStateManager.PairingError = errMsg;
        if (errMsg.Contains("Token", StringComparison.OrdinalIgnoreCase) ||
            errMsg.Contains("Revoked", StringComparison.OrdinalIgnoreCase))
        {
            TokenService.Delete();
            _ = ProcessHandler.PushStatusAsync();
        }
    }

    public static void HandleRevokeResponse()
    {
        Console.WriteLine("[WS] Device revoke confirmed by cloud backend");
        TokenService.Delete();
        DeviceStateManager.ClearPairingCode();
        _ = ProcessHandler.PushStatusAsync();
    }
}
