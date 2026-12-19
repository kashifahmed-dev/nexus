using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Reflection.Metadata;
using System.Runtime.InteropServices;


namespace Nexus.Agent.Services;


public static class CaptureScreenShots
{
    [DllImport("user32.dll")]
    private static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")]
    private static extern int GetSystemMetrics(int nIndex);
    private const int SM_CXSCREEN = 0;
    private const int SM_CYSCREEN = 1;
    static CaptureScreenShots()
    {
        try { SetProcessDPIAware(); } catch { }
    }
    private static readonly string imageSavePath =
        Path.Combine(
            Environment.GetFolderPath(
                Environment.SpecialFolder.LocalApplicationData),
                "Nexus\\Images"
            );

    public record ScreenCaptureResult(
    bool Success,
    string? Base64,
    string? ImageId,
    string Message
);

    public static async Task<ScreenCaptureResult> CaptureScreen()
    {
        try
        {
            Directory.CreateDirectory(imageSavePath);

            int width = GetSystemMetrics(SM_CXSCREEN);
            int height = GetSystemMetrics(SM_CYSCREEN);

            if (width <= 0 || height <= 0)
                return new ScreenCaptureResult(false, null, null, "Invalid Screen Dimension");

            using var bitmap = new Bitmap(width, height, PixelFormat.Format32bppArgb);
            using (var graphics = Graphics.FromImage(bitmap))
            {
                graphics.CopyFromScreen(0, 0, 0, 0, new Size(width, height), CopyPixelOperation.SourceCopy);
            }

            using var ms = new MemoryStream();
            bitmap.Save(ms, ImageFormat.Png);
            byte[] pngBytes = ms.ToArray();

            string randomIdString = $"{Guid.NewGuid():N}"[..8];
            string currentDateTime = $"{DateTime.Now:yyyyMMdd_HHmmss}";
            string imageId = $"{currentDateTime}{randomIdString}.png";
            string savePath = Path.Combine(imageSavePath, imageId);

            await File.WriteAllBytesAsync(savePath, pngBytes);

            string base64 = Convert.ToBase64String(pngBytes);
            return new ScreenCaptureResult(true, base64, imageId, $"Screen captured successfully ({width}x{height})");
        }
        catch (Exception ex)
        {
            return new ScreenCaptureResult(false, null, null, $"Screenshot failed: {ex.Message}");
        }
    }
    public static async Task<(bool Success, List<string>? Images, string Message)> GetImagesBase64ByIds(string[] imageIds)
    {
        try
        {
            List<string> imagesBase64 = [];
            if (imageIds.Length > 10) throw new Exception("imageIds only upto 10 at a time");
            foreach (var imageId in imageIds)
            {
                if (Path.GetFileName(imageId) != imageId)
                {
                    imagesBase64.Add($"CURRUPTED IMAGE_ID ({imageId})");
                    continue;
                }
                string imagePath = Path.Combine(imageSavePath, imageId);
                if (!File.Exists(imagePath))
                {
                    imagesBase64.Add($"IMAGE_DELETED ({imageId})");
                    continue;
                }
                var pngBytes = await File.ReadAllBytesAsync(imagePath);
                string base64 = Convert.ToBase64String(pngBytes);
                imagesBase64.Add(base64);
            }
            return (true, imagesBase64, $"Images found!");
        }
        catch (Exception ex)
        {
            return (false, null, $"Error To get Images: {ex.Message}");
        }
    }
    public static async Task<(bool Success, string Message)> DeleteImageBase64ByIds(string[] imageIds)
    {
        try
        {
            foreach (var imageId in imageIds)
            {
                if (Path.GetFileName(imageId) != imageId) continue; // Skip currepted file name

                string imageFile = Path.Combine(imageSavePath, imageId);

                if (!File.Exists(imageFile)) continue; // Skip Already deleted one
                File.Delete(imageFile);
            }
            return (true, "ALL IMAGE FILE DELETED SUCCESSFULLY");
        }
        catch (Exception ex)
        {

            return (false, $"ERROR WHILE DELETING THE IMAGE FILES: {ex.Message}");
        }
    }
}