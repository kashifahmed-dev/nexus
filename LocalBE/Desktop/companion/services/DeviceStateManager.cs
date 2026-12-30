namespace Nexus.Agent.Services;

using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text.Json;
using System.Text.Json.Nodes;

public static class DeviceStateManager
{
    private static readonly Lock _lock = new();
    private static HashSet<string> _disabledTools = new(StringComparer.OrdinalIgnoreCase);

    public static bool IsServiceEnabled { get; set; } = true;
    public static bool IsConnectedToBackend { get; set; } = false;
    public static bool IsPaired => TokenService.Load().success;
    public static bool IsPendingUnpair => TokenService.LoadState() is { IsPaired: false };
    public static string PairingError { get; set; } = "";
    public sealed record SudoStatus(
        string DeviceId,
        bool IsUnlocked,
        double RemainingSeconds,
        long? ExpiresAt
    );
    public static readonly JsonSerializerOptions sudoStateJsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };
    private static SudoStatus _sudoStatus = new(
        DeviceId: string.Empty,
        IsUnlocked: false,
        RemainingSeconds: 0,
        ExpiresAt: null
    );
    public static void SetSudoStatus(SudoStatus status)
    {
        lock (_lock)
        {
            _sudoStatus = status;
        }
        ;
    }
    public static SudoStatus GetSudoStatus()
    {
        lock (_lock)
        {
            return _sudoStatus;
        }
    }
    public static void SetDisabledTools(IEnumerable<string> tools)
    {
        lock (_lock)
        {
            _disabledTools = new HashSet<string>(tools, StringComparer.OrdinalIgnoreCase);
        }
    }
    public static string[] GetDisabledTools()
    {
        lock (_lock)
        {
            return [.. _disabledTools];
        }
        ;
    }

    public static bool IsToolDisabled(string action, JsonNode? cmdNode = null)
    {
        if (string.IsNullOrWhiteSpace(action)) return false;

        if (action.StartsWith("task_", StringComparison.OrdinalIgnoreCase))
            action = "tasks";

        lock (_lock)
        {
            // Not write_file? → Just check if action is in _disabledTools and return.
            if (!action.Equals("write_file", StringComparison.OrdinalIgnoreCase))
                return _disabledTools.Contains(action);

            // Is write_file, but no files array? → Just check if "write_file" is in _disabledTools
            var files = (cmdNode?["param"]?["files"] ?? cmdNode?["files"]) as JsonArray;
            if (files is not { Count: > 0 })
                return _disabledTools.Contains("write_file");

            //Is write_file with a files array? → Loop through each file:
            // > If mode is "replace" → check "edit_file" in _disabledTools.
            // > Otherwise → check "write_file" in _disabledTools.
            // > If any file matches a disabled tool, return true (block it).
            return files.Any(f =>
            {
                var isReplace = string.Equals(f?["mode"]?.GetValue<string>(), "replace", StringComparison.OrdinalIgnoreCase);
                return _disabledTools.Contains(isReplace ? "edit_file" : "write_file");
            });
        }
    }

    public static void ClearPairingCode()
    {
        lock (_lock)
        {
            PairingError = "";
        }
    }

    public static string GetLocalIpAddress()
    {
        try
        {
            foreach (var ni in NetworkInterface.GetAllNetworkInterfaces())
            {
                if (ni.OperationalStatus != OperationalStatus.Up ||
                    ni.NetworkInterfaceType == NetworkInterfaceType.Loopback)
                    continue;

                var props = ni.GetIPProperties();
                foreach (var addr in props.UnicastAddresses)
                {
                    if (addr.Address.AddressFamily == AddressFamily.InterNetwork &&
                        !IPAddress.IsLoopback(addr.Address))
                    {
                        return addr.Address.ToString();
                    }
                }
            }
            return "127.0.0.1";
        }
        catch
        {
            return "127.0.0.1";
        }
    }
}
