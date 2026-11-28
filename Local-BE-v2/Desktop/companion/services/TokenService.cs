using Nexus.Agent.Models;
using System.Security.Cryptography;
using System.Text;

namespace Nexus.Agent.Services;
public static class TokenService
{

    private static readonly Lock _filelock = new();
    private static readonly string TokenDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Nexus");
    private static readonly string TokenFilePath = Path.Combine(TokenDir, "DeviceToken.dat");
    private static readonly byte[] Entropy = Encoding.UTF8.GetBytes("Nexus.Agent.DeviceToken.v1");
    public static GlobalResponse<string> Load()
    {
        lock (_filelock)
        {
            try
            {
                // Saving the Race condition by putting check inside the lock block
                if (!File.Exists(TokenFilePath))
                {
                    return new GlobalResponse<string> { success = false, data = null, msg = "Token File Not Found or Token was not Created" };
                }
                byte[] encryptedBytes = File.ReadAllBytes(TokenFilePath);

                //Decrypt
                byte[] plainBytes = ProtectedData.Unprotect(encryptedBytes, Entropy, DataProtectionScope.CurrentUser);
                string token = Encoding.UTF8.GetString(plainBytes).Trim();
                if (string.IsNullOrWhiteSpace(token))
                {
                    return new GlobalResponse<string> { success = false, data = null, msg = "Stored token is empty." };
                }
                return new GlobalResponse<string> { success = true, data = token, msg = "Token Loaded Successfully" };
            }
            catch (CryptographicException ex)
            {
                try
                {
                    if (File.Exists(TokenFilePath))
                    {
                        File.Delete(TokenFilePath);
                    }
                }
                catch { }
                return new GlobalResponse<string> { success = false, data = null, msg = $"Token could not be decrypted: {ex.Message}" };
            }
            catch (Exception ex)
            {
                return new GlobalResponse<string> { success = false, data = null, msg = $"Error loading token: {ex.Message}" };
            }
        }
    }
    public static GlobalResponse Save(string? token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return new GlobalResponse { success = false, msg = "Error: The Given Token String is Empty." };
        }
        lock (_filelock)
        {
            try
            {
                Directory.CreateDirectory(TokenDir);
                byte[] plainBytes = Encoding.UTF8.GetBytes(token.Trim());

                // Main Line to Protect Data using Windows DPAPI
                byte[] encryptedBytes = ProtectedData.Protect(plainBytes, Entropy, DataProtectionScope.CurrentUser);
                File.WriteAllBytes(TokenFilePath, encryptedBytes);
                return new GlobalResponse { success = true, msg = "Token saved securely." };
            }
            catch (Exception ex)
            {

                return new GlobalResponse { success = false, msg = $"Failed to Save Token: {ex.Message}" };
            }
        }
    }
    public static GlobalResponse Delete()
    {
        lock (_filelock)
        {
            try
            {
                if (File.Exists(TokenFilePath))
                {
                    File.Delete(TokenFilePath);
                }
                return new GlobalResponse { success = true, msg = "Token deleted." };
            }
            catch (Exception ex)
            {
                return new GlobalResponse { success = false, msg = $"Failed to delete token: {ex.Message}" };
            }
        }
    }

}