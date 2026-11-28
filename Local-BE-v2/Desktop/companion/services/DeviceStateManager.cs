namespace Nexus.Agent.Services;

using System;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;

public static class DeviceStateManager
{
    private static readonly object _lock = new();

    public static bool IsServiceEnabled { get; set; } = true;
    public static bool IsConnectedToBackend { get; set; } = false;
    public static bool IsPaired { get; set; } = false; // Later return the !string.IsNullOrWhiteSpace(TokenService.Load())
    public static string PairingError { get; set; } = "";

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
