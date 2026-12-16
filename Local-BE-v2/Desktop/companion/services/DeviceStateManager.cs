namespace Nexus.Agent.Services;

using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
public static class DeviceStateManager
{
    private static readonly Lock _lock = new();
    private static HashSet<string> _disabledTools = new(StringComparer.OrdinalIgnoreCase);

    public static bool IsServiceEnabled { get; set; } = true;
    public static bool IsConnectedToBackend { get; set; } = false;
    public static bool IsPaired => TokenService.Load().success;
    public static bool IsPendingUnpair => TokenService.LoadState() is { IsPaired: false };
    public static string PairingError { get; set; } = "";

    public static void SetDisabledTools(IEnumerable<string> tools)
    {
        lock (_lock)
        {
            _disabledTools = new HashSet<string>(tools, StringComparer.OrdinalIgnoreCase);
        }
    }

    public static bool IsToolDisabled(string action)
    {
        if (string.IsNullOrWhiteSpace(action)) return false;
        string permKey = action.StartsWith("task_", StringComparison.OrdinalIgnoreCase) ? "tasks" : action;
        lock (_lock)
        {
            return _disabledTools.Contains(permKey);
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
