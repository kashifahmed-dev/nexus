using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.CompilerServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Internal;

using DiffPlex;
using DiffPlex.DiffBuilder;
using DiffPlex.DiffBuilder.Model;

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

    public enum WriteFileMode
    {
        Create,
        Overwrite,
        Append,
        Replace
    }
    public sealed record TextEdit(
        string TargetString,
        string ReplaceString,
        bool ReplaceAll = false
    );
    public sealed record WriteFileRequest(
        string FilePath,
        string? Content,
        WriteFileMode Mode,
        TextEdit[]? Edits = null
    );
    public sealed record WriteFileResult(
        bool success,
        string msg,
        string filePath,
        bool? isCreated,
        string diff = ""
    );

    public static async Task<List<WriteFileResult>> WriteFileContentAsync(WriteFileRequest[] files, CancellationToken cancellationToken = default)
    {
        List<WriteFileResult> changes = new(files.Length);
        foreach (var file in files)
        {
            string filePath = file.FilePath?.Trim() ?? "";

            if (string.IsNullOrWhiteSpace(filePath))
            {
                changes.Add(
                    new WriteFileResult(
                        success: false,
                        msg: "file path is empty",
                        filePath: filePath ?? "",
                        isCreated: false,
                        diff: "no lines changed"
                        )
                    );
                continue;
            }
            try
            {
                bool isExist = File.Exists(filePath);

                if (!isExist && file.Mode != WriteFileMode.Create)
                {
                    changes.Add(new WriteFileResult(
                        success: false,
                        msg: "file not found",
                        filePath: filePath,
                        isCreated: false,
                        diff: "no lines changed"
                    ));
                    continue;
                }

                switch (file.Mode)
                {
                    case WriteFileMode.Create:
                        {
                            if (isExist)
                            {
                                changes.Add(new WriteFileResult(
                                    success: false,
                                    msg: "file already exists",
                                    filePath: filePath,
                                    isCreated: false,
                                    diff: "no lines changed"
                                ));
                                continue;
                            }

                            string? dir = Path.GetDirectoryName(filePath);
                            if (!string.IsNullOrWhiteSpace(dir)) Directory.CreateDirectory(dir);
                            await File.WriteAllTextAsync(filePath, file.Content, cancellationToken);
                            string content = file?.Content ?? "";
                            var entries = content.Replace("\r\n", "\n")
                                                      .Split('\n')
                                                      .Select(line => (ChangeType.Inserted, line));
                            changes.Add(new WriteFileResult(
                                success: true,
                                msg: "file created",
                                filePath: filePath,
                                isCreated: true,
                                diff: FormatDiffLines(filePath, entries)
                            ));
                            break;
                        }

                    case WriteFileMode.Overwrite:
                        {
                            string oldContent = await File.ReadAllTextAsync(filePath, cancellationToken);
                            await File.WriteAllTextAsync(filePath, file.Content, cancellationToken);
                            string content = file?.Content ?? "" ;
                            changes.Add(new WriteFileResult(
                                success: true,
                                msg: "file overwritten",
                                filePath: filePath,
                                isCreated: false,
                                diff: ComputeDiffString(filePath, oldContent, content)
                            ));
                            break;
                        }

                    case WriteFileMode.Append:
                        {
                            string oldContent = await File.ReadAllTextAsync(filePath, cancellationToken);
                            await File.AppendAllTextAsync(filePath, file.Content, cancellationToken);
                            changes.Add(new WriteFileResult(
                                success: true,
                                msg: "content appended",
                                filePath: filePath,
                                isCreated: false,
                                diff: ComputeDiffString(filePath, oldContent, oldContent + file.Content)
                            ));
                            break;
                        }
                    case WriteFileMode.Replace:
                        changes.Add(
                            await ApplyReplaceAsync(
                                filePath, 
                                file.Edits, 
                                cancellationToken)
                            );
                        break;
                    default:
                        changes.Add(new WriteFileResult(
                            success: false,
                            msg: $"unsupported write mode: {file.Mode}",
                            filePath: filePath,
                            isCreated: false,
                            diff: "no lines changed"
                        ));
                        break;
                }

            }
            catch (Exception ex)
            {

                changes.Add(
                    new WriteFileResult(
                        success: false,
                        msg: $"Internal Error: {ex.Message}",
                        filePath,
                        isCreated: false,
                        diff: "no lines changed"
                        )
                    );
            }
        }
        return changes;

    }
    private static async Task<WriteFileResult> ApplyReplaceAsync(
    string filePath,
    TextEdit[]? edits,
    CancellationToken cancellationToken)
    {
        // Earsly return if the length or edits are empty
        if (edits == null || edits.Length == 0)
            return new WriteFileResult(false, "Edits array is required for Replace mode", filePath, false, "no lines changed");

        // Getting Current Content , check for CRLF (\r\n) type and normalise the current content
        string oldContent = await File.ReadAllTextAsync(filePath, cancellationToken);
        bool usesCrlf = oldContent.Contains("\r\n");
        string normOld = oldContent.Replace("\r\n", "\n");

        // Finding strings or lines to change intended by AI  ,
        // and planned it into ARRAY format : start,length,replacement: string .
        var planned = new List<(int Start, int Length, string Replacement)>();

        for (int e = 0; e < edits.Length; e++)
        {
            var edit = edits[e];
            if (string.IsNullOrEmpty(edit.TargetString))
                return new WriteFileResult(false, $"edit[{e}]: TargetString is required", filePath, false, "no lines changed");

            string normTarget = edit.TargetString.Replace("\r\n", "\n");
            string normReplace = (edit.ReplaceString ?? "").Replace("\r\n", "\n");

            var matchIndices = new List<int>();
            int searchFrom = 0;
            // Searching from first occurence and put it as the start point for next search
            while ((searchFrom = normOld.IndexOf(normTarget, searchFrom, StringComparison.Ordinal)) != -1)
            {
                matchIndices.Add(searchFrom);
                searchFrom += normTarget.Length;
            }

            if (matchIndices.Count == 0)
                return new WriteFileResult(false, $"edit[{e}]: target string not found", filePath, false, "no lines changed");

            if (matchIndices.Count > 1 && !edit.ReplaceAll)
                return new WriteFileResult(false, $"edit[{e}]: matched {matchIndices.Count} locations; provide more context or set ReplaceAll = true", filePath, false, "no lines changed");

            foreach (int idx in matchIndices)
                planned.Add((idx, normTarget.Length, normReplace));
        }

        // Sort by Start ascending to detect overlaps
        planned.Sort((a, b) => a.Start.CompareTo(b.Start));
        for (int i = 1; i < planned.Count; i++)
        {
            if (planned[i].Start < planned[i - 1].Start + planned[i - 1].Length)
                return new WriteFileResult(false, "overlapping edits detected; no changes applied", filePath, false, "no lines changed");
        }

        // Apply from bottom to top so earlier indices never shift
        var sb = new StringBuilder(normOld);
        for (int i = planned.Count - 1; i >= 0; i--)
        {
            var (start, length, replacement) = planned[i];
            sb.Remove(start, length);
            sb.Insert(start, replacement);
        }
        // New Content of the file and writing the file
        string normNew = sb.ToString();
        string finalContent = usesCrlf ? normNew.Replace("\n", "\r\n") : normNew;
        await File.WriteAllTextAsync(filePath, finalContent, cancellationToken);

        return new WriteFileResult(
            success: true,
            msg: $"file updated ({planned.Count} replacement(s))",
            filePath: filePath,
            isCreated: false,
            diff: ComputeDiffString(filePath, oldContent, finalContent)
        );
    }
    public static string FormatDiffLines(
    string filePath,
    IEnumerable<(ChangeType Type, string Text)> entries,
    bool includeHeader = true)
    {
        var sb = new StringBuilder();
        string fileName = Path.GetFileName(filePath);

        if (includeHeader)
        {
            sb.AppendLine($"--- a/{fileName}");
            sb.AppendLine($"+++ b/{fileName}");
        }
        int line = 1;
        foreach (var (type, text) in entries)
        {
            string prefix = type switch
            {
                ChangeType.Inserted => "+",
                ChangeType.Deleted => "-",
                _ => " "
            };
            sb.AppendLine($"{prefix} {line} | {text}");
            if (type != ChangeType.Deleted && text != "...")
                line++;
        }

        return sb.ToString();
    }
    public static string ComputeDiffString(string filePath, string oldContent, string newContent, int contextLines = 4)
    {
        string normalizedOldContent = oldContent.Replace("\r\n", "\n");
        string normalizedNewContent = newContent.Replace("\r\n", "\n");
        if (normalizedOldContent == normalizedNewContent) return "no new lines added";
        var diff = InlineDiffBuilder.Diff(normalizedOldContent, normalizedNewContent);
        var lines = diff.Lines;

        var changedIndices = new HashSet<int>();
        for (int i = 0; i < lines.Count; i++)
        {
            if (lines[i].Type != ChangeType.Unchanged)
                changedIndices.Add(i);
        }

        if (changedIndices.Count == 0) return "no lines changed";

        var entries = new List<(ChangeType Type, string Text)>();
        bool inHunk = false;
        int lastWritten = -1;

        for (int i = 0; i < lines.Count; i++)
        {
            bool nearChange = changedIndices.Any(idx => Math.Abs(idx - i) <= contextLines);
            if (!nearChange)
            {
                inHunk = false;
                continue;
            }

            if (!inHunk && lastWritten != -1)
                entries.Add((ChangeType.Unchanged, "..."));

            inHunk = true;
            lastWritten = i;
            entries.Add((lines[i].Type, lines[i].Text));
        }

        return FormatDiffLines(filePath, entries);
    }
}
