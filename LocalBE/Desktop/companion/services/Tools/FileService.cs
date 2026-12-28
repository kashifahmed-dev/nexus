using System;
using System.IO;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Internal;

namespace Nexus.Agent.Services.Tools;

public static class FileService
{
    public static async Task<string> ReadFileAsync(
        string filePath,
        string? fileType = null,
        int startLine = 1,
        int endLine = 200,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(filePath))
            return "Error: File path is empty.";

        if (!File.Exists(filePath))
            return $"Error: File not found at '{filePath}'.";

        if (startLine < 1)
            startLine = 1;

        if (endLine < startLine)
            return $"Error: endLine ({endLine}) cannot be less than startLine ({startLine}).";

        var sb = new StringBuilder();
        int currentLine = 0;

        string typeLabel = string.IsNullOrWhiteSpace(fileType) ? Path.GetExtension(filePath) : fileType;
        sb.AppendLine($"File: {filePath} ({typeLabel}) [Lines {startLine}-{endLine}]");
        sb.AppendLine(new string('-', 40));

        try
        {
            await foreach (var line in File.ReadLinesAsync(filePath, cancellationToken))
            {
                currentLine++;

                if (currentLine < startLine)
                    continue;

                if (currentLine > endLine)
                    break;

                sb.AppendLine($"{currentLine,4} | {line}");
            }

            if (currentLine < startLine)
                return $"Error: startLine ({startLine}) exceeds total lines in file ({currentLine}).";

            return sb.ToString();
        }
        catch (Exception ex)
        {
            return $"Error reading file '{filePath}': {ex.Message}";
        }
    }

    public sealed record WriteFileRequest(
        string Path,
        string Content,
        bool Overwrite = false,
        bool Append = false
    );
    public sealed record WriteFileResult(
        bool success,
        string msg,
        string diff = ""
    );

    private static readonly string TempFolderPath = Path.Combine(Path.GetTempPath(), "fileExchange");
    public static async Task<WriteFileResult> WriteFileContentAsnc(WriteFileRequest request, CancellationToken cancellationToken = default)
    {
        Console.WriteLine(TempFolderPath);
    }
}
