namespace Nexus.Agent.Services;
public static class TokenService
{
    private static readonly object _filelock = new();
    private static string ConfigDir = "%AppData%\\Nexus";
    private static string TokenFilePath = "%LocalAppData%\\Nexus\\deviceToken.dat";
    public static string? Load()
    {
        lock (_filelock)
        {
            // Return the loaded Token after decryption using DPAPI
        }
        return "string returned for testing";
    }
    public static bool Save(string token)
    {
        lock (_filelock)
        {

        }
        return true; // Return for Testing..
    }

}