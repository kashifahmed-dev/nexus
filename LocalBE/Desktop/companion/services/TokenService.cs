using Nexus.Agent.Models;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace Nexus.Agent.Services;

public sealed record StoredTokenState(string Token, bool IsPaired);

public static class TokenService
{
    private static readonly Lock _filelock = new();
    private static readonly string TokenDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Nexus");
    private static readonly string TokenFilePath = Path.Combine(TokenDir, "DeviceToken.dat");
    private static readonly byte[] Entropy = Encoding.UTF8.GetBytes("Nexus.Agent.DeviceToken.v1");
    private static readonly JsonSerializerOptions _jsonOptions = new() { PropertyNameCaseInsensitive = true };

    private static StoredTokenState? ReadDecryptedStateUnsafe()
    {
        if (!File.Exists(TokenFilePath)) return null;

        byte[] encryptedBytes = File.ReadAllBytes(TokenFilePath);
        byte[] plainBytes = ProtectedData.Unprotect(encryptedBytes, Entropy, DataProtectionScope.CurrentUser);
        string raw = Encoding.UTF8.GetString(plainBytes).Trim();
        if (string.IsNullOrWhiteSpace(raw)) return null;

        if (raw.StartsWith('{'))
        {
            var parsed = JsonSerializer.Deserialize<StoredTokenState>(raw, _jsonOptions);
            if (parsed == null || string.IsNullOrWhiteSpace(parsed.Token)) return null;
            return parsed with { Token = parsed.Token.Trim() };
        }

        // Preserve backward compatibility with legacy plain-text tokens
        return new StoredTokenState(raw, IsPaired: true);
    }

    private static void WriteEncryptedStateUnsafe(StoredTokenState state)
    {
        Directory.CreateDirectory(TokenDir);
        string serialized = JsonSerializer.Serialize(state);
        byte[] plainBytes = Encoding.UTF8.GetBytes(serialized);
        byte[] encryptedBytes = ProtectedData.Protect(plainBytes, Entropy, DataProtectionScope.CurrentUser);
        File.WriteAllBytes(TokenFilePath, encryptedBytes);
    }

    public static StoredTokenState? LoadState()
    {
        lock (_filelock)
        {
            try
            {
                return ReadDecryptedStateUnsafe();
            }
            catch (CryptographicException)
            {
                try
                {
                    if (File.Exists(TokenFilePath)) File.Delete(TokenFilePath);
                }
                catch { }
                return null;
            }
            catch
            {
                return null;
            }
        }
    }

    public static GlobalResponse<string> Load()
    {
        lock (_filelock)
        {
            try
            {
                var state = ReadDecryptedStateUnsafe();
                if (state == null)
                {
                    return new GlobalResponse<string> { success = false, data = null, msg = "Token File Not Found or Token was not Created" };
                }
                if (!state.IsPaired)
                {
                    return new GlobalResponse<string> { success = false, data = null, msg = "Device unpair is pending cloud sync." };
                }
                return new GlobalResponse<string> { success = true, data = state.Token, msg = "Token Loaded Successfully" };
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

    public static GlobalResponse Save(string? token, bool isPaired = true)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return new GlobalResponse { success = false, msg = "Error: The Given Token String is Empty." };
        }
        lock (_filelock)
        {
            try
            {
                WriteEncryptedStateUnsafe(new StoredTokenState(token.Trim(), isPaired));
                return new GlobalResponse { success = true, msg = "Token saved securely." };
            }
            catch (Exception ex)
            {
                return new GlobalResponse { success = false, msg = $"Failed to Save Token: {ex.Message}" };
            }
        }
    }

    public static bool MarkPendingUnpair()
    {
        lock (_filelock)
        {
            try
            {
                var state = ReadDecryptedStateUnsafe();
                if (state == null) return true;
                if (!state.IsPaired) return true;
                WriteEncryptedStateUnsafe(state with { IsPaired = false });
                return true;
            }
            catch
            {
                return false;
            }
        }
    }

    public static void DeleteIfTokenMatches(string expectedToken)
    {
        lock (_filelock)
        {
            try
            {
                var state = ReadDecryptedStateUnsafe();
                if (state != null && string.Equals(state.Token, expectedToken, StringComparison.Ordinal))
                {
                    if (File.Exists(TokenFilePath)) File.Delete(TokenFilePath);
                }
            }
            catch { }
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
