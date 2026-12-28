using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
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
        string FilePath,
        string Content,
        string? TargetString,
        string? ReplaceString,
        bool isNew = false,
        bool Overwrite = false,
        bool Append = false
    );
    public sealed record WriteFileResult(
        bool success,
        string msg,
        string filePath,
        bool? isCreated,
        string diff = ""
    );

    public static async Task<WriteFileResult[]> WriteFileContentAsync(WriteFileRequest[] files, CancellationToken cancellationToken = default)
    {
        string runDir = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(runDir);
        List<WriteFileResult> changes = new List<WriteFileResult>(files.Length);
        foreach (var file in files)
        {
            string filePath = file.FilePath;
            bool isExist = File.Exists(filePath);
            if (!isExist)
            {
                // FIle not found and should not be created
                if (!file.isNew)
                {
                    changes.Add(new WriteFileResult(
                        success: false,
                        msg: "file not found",
                        filePath: filePath,
                        isCreated: false,
                        diff: "no line changed"
                    ));
                    continue;
                }
                // Getting and checking of the file path directory
                string? dir = Path.GetDirectoryName(filePath);
                if (!string.IsNullOrWhiteSpace(dir)) Directory.CreateDirectory(dir);
                await File.WriteAllTextAsync(filePath, file.Content, cancellationToken);
                changes.Add(
                    new WriteFileResult
                    (
                        success: true,
                        msg: $"file created",
                        filePath,
                        isCreated: true,
                        diff: ""

                    )
                );
                continue;
            }
            if (!file.Overwrite && !file.Append)
            {
                changes.Add(new WriteFileResult(
                   success: false,
                   msg: "file exists but Overwrite/Append is false, can't modify the file",
                   filePath: file.FilePath,
                   diff: "no lines changed",
                   isCreated: false
               ));
                continue;
            }

            if (file.Overwrite)
            {
                await File.WriteAllTextAsync(filePath, file.Content, cancellationToken);
                changes.Add(new WriteFileResult(
                    success: true,
                    msg: "file overwritten",
                    filePath: filePath,
                    isCreated: false,
                    diff: ""
                ));
                continue;
            }

            if (file.Append)
            {
                await File.AppendAllTextAsync(filePath, file.Content, cancellationToken);
                changes.Add(new WriteFileResult(
                    success: true,
                    msg: "content appended",
                    filePath: filePath,
                    isCreated: false,
                    diff: ""
                ));
                continue;
            }
        }

    }
}
