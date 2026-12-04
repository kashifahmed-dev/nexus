namespace Nexus.Agent.Services;

using System.Collections.Concurrent;
using System.Diagnostics;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.VisualBasic;
using Nexus.Agent.Models;
using Porta.Pty;

public static class ExecuteServices
{
    public const int threshold = 5000;
    public const int MaxFinishedTasksInRam = 20;
    private static readonly string TaskLogsDir = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
        "Nexus",
        "task_logs"
    );

    // Tier 1: Active / Running Tasks (PTY)
    public static readonly ConcurrentDictionary<string, IPtyConnection> ActiveTasks = new();
    public static readonly ConcurrentDictionary<string, (string Cmd, string Goal)> TaskMetadata = new();
    public static readonly ConcurrentDictionary<string, ConcurrentQueue<string>> TaskLogBuffers = new();
    public static readonly ConcurrentDictionary<string, int> TaskExitCodes = new();

    // Tier 2: Recent Finished Tasks in RAM (FIFO max 20)
    public static readonly ConcurrentDictionary<string, TaskHistoryRecord> FinishedTasks = new();
    private static readonly ConcurrentQueue<string> FinishedTasksQueue = new();
    private static readonly object _evictionLock = new();

    public static void RecordFinishedTask(TaskHistoryRecord record)
    {
        FinishedTasks[record.TaskId] = record;
        FinishedTasksQueue.Enqueue(record.TaskId);

        // FIFO eviction to Tier 3 (Disk) if RAM capacity > 20
        lock (_evictionLock)
        {
            while (FinishedTasksQueue.Count > MaxFinishedTasksInRam)
            {
                if (FinishedTasksQueue.TryDequeue(out var oldestTaskId))
                {
                    if (FinishedTasks.TryRemove(oldestTaskId, out var evicted))
                    {
                        // Spill to disk archive
                        SaveTaskToDisk(evicted);
                    }
                    TaskLogBuffers.TryRemove(oldestTaskId, out _);
                    TaskExitCodes.TryRemove(oldestTaskId, out _);
                    TaskMetadata.TryRemove(oldestTaskId, out _);
                }
            }
        }
    }

    private static void SaveTaskToDisk(TaskHistoryRecord record)
    {
        try
        {
            Directory.CreateDirectory(TaskLogsDir);
            string filePath = Path.Combine(TaskLogsDir, $"{record.TaskId}.json");
            string json = JsonSerializer.Serialize(record, new JsonSerializerOptions { WriteIndented = true });
            File.WriteAllText(filePath, json);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[Tasks] Error saving task {record.TaskId} to disk: {ex.Message}");
        }
    }

    private static TaskHistoryRecord? LoadTaskFromDisk(string taskId)
    {
        try
        {
            string filePath = Path.Combine(TaskLogsDir, $"{taskId}.json");
            if (File.Exists(filePath))
            {
                string json = File.ReadAllText(filePath);
                return JsonSerializer.Deserialize<TaskHistoryRecord>(json);
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[Tasks] Error loading task {taskId} from disk: {ex.Message}");
        }
        return null;
    }

    private static readonly Regex OscTitleRegex = new(@"(?:\x1b\]|\u001b\]|\])0;[^\x07\x1b\r\n]*(?:\x07|\x1b\\)?", RegexOptions.Compiled);
    private static readonly Regex CursorPositionRegex = new(@"[\u001b\x1b]\[\d+;\d+[Hhf]", RegexOptions.Compiled);
    private static readonly Regex AnsiCsiRegex = new(@"[\u001b\x1b]\[[0-9;?]*[a-zA-Z]", RegexOptions.Compiled);
    private static readonly Regex VtCharsetRegex = new(@"[\u001b\x1b]\([a-zA-Z]", RegexOptions.Compiled);
    private static readonly Regex VtMiscRegex = new(@"[\u001b\x1b][=>]", RegexOptions.Compiled);
    private static readonly Regex ConsecutiveNewlinesRegex = new(
        @"(\r?\n){3,}",
        RegexOptions.Compiled
    );
    public static string SanitizeTerminalOutput(string raw)
    {
        if (string.IsNullOrEmpty(raw)) return string.Empty;
        try
        {
            string cleaned = CursorPositionRegex?.Replace(raw, "\r\n") ?? raw;
            cleaned = AnsiCsiRegex?.Replace(cleaned, string.Empty) ?? cleaned;
            cleaned = VtCharsetRegex?.Replace(cleaned, string.Empty) ?? cleaned;
            cleaned = VtMiscRegex?.Replace(cleaned, string.Empty) ?? cleaned;
            cleaned = OscTitleRegex?.Replace(cleaned, string.Empty) ?? cleaned;
            cleaned = cleaned.Replace("\x07", string.Empty);
            cleaned = ConsecutiveNewlinesRegex?.Replace(cleaned, "\r\n") ?? cleaned;
            return cleaned.Trim();
        }
        catch
        {
            return raw.Trim();
        }
    }

    public static async Task<CommandResponse> RunAsync(RunCommandDto body)
    {
        if (string.IsNullOrWhiteSpace(body.Command))
        {
            return new CommandResponse
            {
                Cmd = "",
                Msg = "Command cannot be empty.",
                IsSuccess = false,
                ExitCode = 1
            };
        }

        // Prefix script with environment configuration:
        // 1. $ProgressPreference = 'SilentlyContinue' suppresses noisy CLIXML progress bars from stderr.
        // 2. $OutputEncoding = UTF-8 ensures full character fidelity.
        // 3. Read-Host shim forwards console prompts to stdout so they stream immediately.
        string fullScript = $@"
$ProgressPreference = 'SilentlyContinue';
Set-PSReadLineOption -BellStyle None -ErrorAction SilentlyContinue;
$OutputEncoding = [Console]::OutputEncoding = [System.Text.Encoding]::UTF8;
Remove-Item Alias:echo -Force -ErrorAction SilentlyContinue;
function echo {{ Write-Output ($args -join ' ') }};
function Read-Host {{ param([Parameter(Position=0)][string]$Prompt) if ($Prompt) {{ [Console]::Out.Write($Prompt + ': ') }}; Microsoft.PowerShell.Utility\Read-Host }}
{body.Command}
";

        byte[] cmdBytes = Encoding.Unicode.GetBytes(fullScript);
        string encodedCmd = Convert.ToBase64String(cmdBytes);

        var options = new PtyOptions
        {
            App = "powershell.exe",
            CommandLine = ["-NoProfile", "-EncodedCommand", encodedCmd],
            Cwd = Directory.GetCurrentDirectory(),
            Cols = 120,
            Rows = 30,
            Environment = new Dictionary<string, string>
            {
                ["PYTHONUNBUFFERED"] = "1",
                ["FORCE_COLOR"] = "1",
                ["GIT_FLUSH"] = "1",
                ["CLICOLOR_FORCE"] = "1",
                ["TERM"] = "xterm-256color",
                ["COLORTERM"] = "truecolor"
            }
        };

        var outputBuilder = new StringBuilder();
        string currentTaskId = body.TaskId ?? "";
        IPtyConnection? pty = null;

        try
        {
            pty = await PtyProvider.SpawnAsync(options, CancellationToken.None);
            int pid = pty.Pid;
            currentTaskId = body.TaskId ?? $"task-{pid}";
            ActiveTasks.TryAdd(currentTaskId, pty);
            TaskLogBuffers.TryAdd(currentTaskId, new ConcurrentQueue<string>());

            var exitTcs = new TaskCompletionSource<int>(TaskCreationOptions.RunContinuationsAsynchronously);
            pty.ProcessExited += (s, e) => exitTcs.TrySetResult(e.ExitCode);

            // Asynchronous chunk-based stream reader: captures raw VT100 / ANSI text, progress bars, and prompts immediately
            var streamTask = Task.Run(async () =>
            {
                byte[] buffer = new byte[1024];
                try
                {
                    using var stream = pty.ReaderStream;
                    while (true)
                    {
                        int read = await stream.ReadAsync(buffer, 0, buffer.Length);
                        if (read == 0) break;

                        string chunk = Encoding.UTF8.GetString(buffer, 0, read);
                        // 1. Strip OSC window title noise and ASCII BEL (\x07) to completely extinguish Windows system chimes
                        chunk = OscTitleRegex.Replace(chunk, string.Empty).Replace("\x07", string.Empty);
                        // Console.Write(chunk);
                        outputBuilder.Append(chunk);

                        var queue = TaskLogBuffers.GetOrAdd(currentTaskId, _ => new ConcurrentQueue<string>());
                        queue.Enqueue(chunk);
                        while (queue.Count > 200) queue.TryDequeue(out _);

                        _ = WebSocketClientService.BroadcastEventAsync(new
                        {
                            type = "cmd_chunk",
                            taskId = currentTaskId,
                            pid,
                            chunk
                        });
                    }
                }
                catch { }
            });

            if (body.IsDaemon)
            {
                return TaskManager("daemon", body.Command, pty, currentTaskId, outputBuilder, exitTcs, body.TaskGoal);
            }

            // 1.5s threshold race (<1.5s returns synchronously to AI; >1.5s promotes to background task)
            Task winner = await Task.WhenAny(exitTcs.Task, Task.Delay(threshold));

            if (winner == exitTcs.Task)
            {
                int exitCode = await exitTcs.Task;
                await Task.Delay(150);
                ActiveTasks.TryRemove(currentTaskId, out _);
                pty.Dispose();

                return new CommandResponse
                {
                    Cmd = body.Command,
                    Msg = exitCode == 0 ? "Command executed successfully." : "Command failed.",
                    TerminalOutput = SanitizeTerminalOutput(outputBuilder.ToString()),
                    TerminalError = "",
                    IsSuccess = exitCode == 0,
                    ExitCode = exitCode,
                    Pid = pid.ToString(),
                    TaskId = currentTaskId,
                    TaskGoal = body.TaskGoal ?? "No Goal Defined"
                };
            }

            return TaskManager("event", body.Command, pty, currentTaskId, outputBuilder, exitTcs, body.TaskGoal);
        }
        catch (Exception ex)
        {
            try { pty?.Kill(); } catch { }
            pty?.Dispose();
            ActiveTasks.TryRemove(currentTaskId, out _);

            return new CommandResponse
            {
                Cmd = body.Command,
                Msg = $"Execution error: {ex.Message}",
                TerminalOutput = outputBuilder.ToString(),
                TerminalError = ex.Message,
                IsSuccess = false,
                ExitCode = 1,
                Pid = pty?.Pid.ToString(),
                TaskId = currentTaskId,
                TaskGoal = body.TaskGoal ?? "No Goal Defined"
            };
        }
    }

    public static CommandResponse TaskManager(string Work, string command, IPtyConnection pty, string taskId, StringBuilder outputBuilder, TaskCompletionSource<int> exitTcs, string? taskGoal = null)
    {
        int pid = pty.Pid;
        ActiveTasks.TryAdd(taskId, pty);
        string safeGoal = !string.IsNullOrWhiteSpace(taskGoal) ? taskGoal : "No Goal Defined";
        TaskMetadata[taskId] = (command, safeGoal);

        _ = WebSocketClientService.BroadcastEventAsync(new
        {
            type = "task_promoted",
            taskId,
            pid,
            cmd = command,
            goal = safeGoal
        });

        bool isDaemon = Work != "event";
        _ = Task.Run(async () => await TaskWatcher(pty, taskId, pid, outputBuilder, exitTcs, isDaemon));

        return new CommandResponse
        {
            Cmd = command,
            Msg = isDaemon
                ? $"Daemon service '{taskId}' started in the background (PID: {pid}). Goal: {safeGoal}"
                : $"Task '{taskId}' is running in the background (PID: {pid}). Goal: {safeGoal}",
            TerminalOutput = SanitizeTerminalOutput(outputBuilder.ToString()),
            TerminalError = "",
            IsSuccess = true,
            ExitCode = null,
            Pid = pid.ToString(),
            TaskId = taskId,
            TaskGoal = safeGoal
        };
    }

    public static async Task TaskWatcher(IPtyConnection pty, string currentTaskId, int pid, StringBuilder outputBuilder, TaskCompletionSource<int> exitTcs, bool isDaemon)
    {
        string type = isDaemon ? "daemon_stopped" : "task_finished";
        string taskId = currentTaskId;
        int exitCode = 0;
        bool crashed = false;
        string terminalOutput = "";
        string terminalError = "";
        try
        {
            int finalExit = await exitTcs.Task;
            await Task.Delay(100);
            TaskExitCodes[currentTaskId] = finalExit;
            ActiveTasks.TryRemove(currentTaskId, out _);
            exitCode = finalExit;
            crashed = finalExit != 0;

            // Take the last ~40 lines so we don't flood the AI with thousands of progress bar lines
            string fullSanitized = SanitizeTerminalOutput(outputBuilder.ToString());
            var lines = fullSanitized.Split(new[] { "\r\n", "\n" }, StringSplitOptions.None);
            terminalOutput = string.Join("\n", lines.TakeLast(40));

            // Tier 2: Record in FinishedTasks RAM Ring Buffer
            string cmd = TaskMetadata.TryGetValue(currentTaskId, out var meta) ? meta.Cmd : "";
            string goal = TaskMetadata.TryGetValue(currentTaskId, out var meta2) ? meta2.Goal : "No Goal Defined";

            RecordFinishedTask(new TaskHistoryRecord
            {
                TaskId = currentTaskId,
                Pid = pid,
                Cmd = cmd,
                Goal = goal,
                Status = crashed ? "failed" : "completed",
                ExitCode = finalExit,
                TerminalOutput = fullSanitized,
                TerminalError = "",
                FinishedAt = DateTime.UtcNow
            });
        }
        catch (Exception ex)
        {
            exitCode = 1;
            crashed = true;
            terminalError = ex.Message;

            string cmd = TaskMetadata.TryGetValue(currentTaskId, out var meta) ? meta.Cmd : "";
            string goal = TaskMetadata.TryGetValue(currentTaskId, out var meta2) ? meta2.Goal : "No Goal Defined";

            RecordFinishedTask(new TaskHistoryRecord
            {
                TaskId = currentTaskId,
                Pid = pid,
                Cmd = cmd,
                Goal = goal,
                Status = "failed",
                ExitCode = 1,
                TerminalOutput = SanitizeTerminalOutput(outputBuilder.ToString()),
                TerminalError = terminalError,
                FinishedAt = DateTime.UtcNow
            });
        }

        await WebSocketClientService.BroadcastEventAsync(new
        {
            type,
            taskId,
            pid,
            exitCode,
            crashed,
            terminalOutput,
            terminalError
        });
        pty.Dispose();
    }

    public static CommandResponse PeekTask(string taskId, int limit = 50)
    {
        // Tier 1: Check Active / Running Tasks (RAM)
        if (ActiveTasks.TryGetValue(taskId, out var pty))
        {
            string combinedOutput = "";
            if (TaskLogBuffers.TryGetValue(taskId, out var buffer))
            {
                var lastLines = buffer.TakeLast(limit).ToArray();
                combinedOutput = string.Join("", lastLines);
            }
            string goal = TaskMetadata.TryGetValue(taskId, out var meta) ? meta.Goal : "No Goal Defined";
            string cmd = TaskMetadata.TryGetValue(taskId, out var meta2) ? meta2.Cmd : "";

            return new CommandResponse
            {
                TaskId = taskId,
                Cmd = cmd,
                IsSuccess = true,
                TaskGoal = goal,
                Msg = "Task is still running.",
                TerminalOutput = SanitizeTerminalOutput(combinedOutput),
                ExitCode = null,
                Pid = pty.Pid.ToString()
            };
        }

        // Tier 2: Check Recent Finished Tasks (RAM FIFO)
        if (FinishedTasks.TryGetValue(taskId, out var ramRecord))
        {
            var lines = ramRecord.TerminalOutput.Split(new[] { "\r\n", "\n" }, StringSplitOptions.None);
            string slicedOutput = string.Join("\n", lines.TakeLast(limit));

            return new CommandResponse
            {
                TaskId = taskId,
                Cmd = ramRecord.Cmd,
                IsSuccess = ramRecord.ExitCode == 0,
                TaskGoal = ramRecord.Goal,
                Msg = $"Task {ramRecord.Status} (Exit code: {ramRecord.ExitCode}).",
                TerminalOutput = slicedOutput,
                TerminalError = ramRecord.TerminalError,
                ExitCode = ramRecord.ExitCode,
                Pid = ramRecord.Pid.ToString()
            };
        }

        // Tier 3: Check Disk Archive (Cold Storage)
        var diskRecord = LoadTaskFromDisk(taskId);
        if (diskRecord != null)
        {
            var lines = diskRecord.TerminalOutput.Split(new[] { "\r\n", "\n" }, StringSplitOptions.None);
            string slicedOutput = string.Join("\n", lines.TakeLast(limit));

            return new CommandResponse
            {
                TaskId = taskId,
                Cmd = diskRecord.Cmd,
                IsSuccess = diskRecord.ExitCode == 0,
                TaskGoal = diskRecord.Goal,
                Msg = $"Task {diskRecord.Status} [loaded from disk archive] (Exit code: {diskRecord.ExitCode}).",
                TerminalOutput = slicedOutput,
                TerminalError = diskRecord.TerminalError,
                ExitCode = diskRecord.ExitCode,
                Pid = diskRecord.Pid.ToString()
            };
        }

        // Fallback: Not Found anywhere
        return new CommandResponse
        {
            TaskId = taskId,
            IsSuccess = false,
            Msg = $"Task '{taskId}' was not found in active memory or archived logs.",
            TerminalOutput = "",
            ExitCode = 1
        };
    }

    private static readonly Dictionary<string, string> NamedKeys = new(StringComparer.OrdinalIgnoreCase)
    {
        ["enter"] = "\r",
        ["return"] = "\r",
        ["up"] = "\x1b[A",
        ["arrowup"] = "\x1b[A",
        ["down"] = "\x1b[B",
        ["arrowdown"] = "\x1b[B",
        ["right"] = "\x1b[C",
        ["arrowright"] = "\x1b[C",
        ["left"] = "\x1b[D",
        ["arrowleft"] = "\x1b[D",
        ["tab"] = "\t",
        ["shifttab"] = "\x1b[Z",
        ["backtab"] = "\x1b[Z",
        ["esc"] = "\x1b",
        ["escape"] = "\x1b",
        ["space"] = " ",
        ["backspace"] = "\x7f",
        ["ctrlc"] = "\x03",
        ["ctrld"] = "\x04",
        ["ctrlz"] = "\x1a",
    };

    private static string DecodeRawEscapes(string raw) => raw
        .Replace("\\r", "\r")
        .Replace("\\n", "\n")
        .Replace("\\t", "\t")
        .Replace("\\x1b", "\x1b", StringComparison.OrdinalIgnoreCase)
        .Replace("\\u001b", "\x1b", StringComparison.OrdinalIgnoreCase)
        .Replace("\\x03", "\x03", StringComparison.OrdinalIgnoreCase)
        .Replace("\\x04", "\x04", StringComparison.OrdinalIgnoreCase);

    public static async Task SendTaskInput(string taskId, string? input, bool isRaw = false, string? key = null)
    {
        if (!ActiveTasks.TryGetValue(taskId, out var pty))
        {
            throw new InvalidOperationException($"Task {taskId} is not running.");
        }

        if (input == null && string.IsNullOrWhiteSpace(key))
        {
            throw new ArgumentException("Either 'input' or 'key' must be provided.");
        }

        string payload;
        if (!string.IsNullOrWhiteSpace(key))
        {
            string normalizedKey = key.Trim().Replace("_", "").Replace("-", "").Replace("+", "").Replace(" ", "");
            if (!NamedKeys.TryGetValue(normalizedKey, out string? keySeq))
            {
                throw new ArgumentException($"Unsupported key '{key}'. Supported: enter, up, down, left, right, tab, shift_tab, space, esc, backspace, ctrl_c, ctrl_d.");
            }
            payload = string.IsNullOrEmpty(input) ? keySeq : input + keySeq;
        }
        else if (isRaw)
        {
            payload = DecodeRawEscapes(input ?? string.Empty);
        }
        else if (input != null && input.StartsWith("\x1b", StringComparison.Ordinal))
        {
            payload = input;
        }
        else
        {
            payload = (input ?? string.Empty).TrimEnd('\r', '\n') + "\r";
        }

        byte[] bytes = Encoding.UTF8.GetBytes(payload);
        await pty.WriterStream.WriteAsync(bytes, 0, bytes.Length);
        await pty.WriterStream.FlushAsync();
    }
    public static bool KillTask(string taskIdOrPid)
    {
        string? matchedTaskId = null;
        int? matchedPid = null;

        // 1. Check if TaskId matches
        if (ActiveTasks.TryRemove(taskIdOrPid, out var pty))
        {
            matchedTaskId = taskIdOrPid;
            matchedPid = pty.Pid;
            try { pty.Kill(); } catch { }
            try
            {
                var p = System.Diagnostics.Process.GetProcessById(pty.Pid);
                p.Kill(entireProcessTree: true);
                p.Dispose();
            }
            catch { }
            pty.Dispose();
        }
        // 2. Check if PID matches
        else if (int.TryParse(taskIdOrPid, out int targetPid))
        {
            foreach (var kvp in ActiveTasks)
            {
                if (kvp.Value.Pid == targetPid)
                {
                    matchedTaskId = kvp.Key;
                    matchedPid = targetPid;
                    ActiveTasks.TryRemove(kvp.Key, out _);
                    try { kvp.Value.Kill(); } catch { }
                    kvp.Value.Dispose();
                    break;
                }
            }

            try
            {
                var p = System.Diagnostics.Process.GetProcessById(targetPid);
                p.Kill(entireProcessTree: true);
                p.Dispose();
            }
            catch { }
        }

        if (!string.IsNullOrEmpty(matchedTaskId))
        {
            string killedCmd = TaskMetadata.TryGetValue(matchedTaskId, out var kMeta) ? kMeta.Cmd : "";
            string killedGoal = TaskMetadata.TryGetValue(matchedTaskId, out var kMeta2) ? kMeta2.Goal : "No Goal Defined";
            string currentLogs = "";
            if (TaskLogBuffers.TryGetValue(matchedTaskId, out var buf))
            {
                currentLogs = SanitizeTerminalOutput(string.Join("", buf.ToArray()));
            }

            RecordFinishedTask(new TaskHistoryRecord
            {
                TaskId = matchedTaskId,
                Pid = matchedPid ?? 0,
                Cmd = killedCmd,
                Goal = killedGoal,
                Status = "killed",
                ExitCode = -1,
                TerminalOutput = currentLogs,
                FinishedAt = DateTime.UtcNow
            });
            return true;
        }

        return false;
    }

    public static async Task<CommandResponse> StartApplication(StartAppDto body)
    {
        string target = body.Application?.Trim() ?? "";
        if (string.IsNullOrWhiteSpace(target))
        {
            return new CommandResponse
            {
                Cmd = "",
                Msg = "Application path or name cannot be empty.",
                IsSuccess = false,
                ExitCode = 1
            };
        }
        var ignoredWrappers = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
            {
                "conhost", "cmd", "powershell", "pwsh", "openconsole", "werfault"
            };
        try
        {
            var beforePids = Process.GetProcesses().Select(p => p.Id).ToHashSet();

            var psi = new ProcessStartInfo
            {
                FileName = target,
                Arguments = body.Arguments,
                WorkingDirectory = Directory.Exists(target) ? target : (File.Exists(target) ? Path.GetDirectoryName(target) : ""),
                UseShellExecute = true,
            };

            var process = Process.Start(psi);

            // Wait 5000ms for heavier apps/games to spawn and render their UI
            await Task.Delay(5000);

            Process? detectedProcess = null;

            var afterProcesses = Process.GetProcesses();
            var newProcess = afterProcesses.FirstOrDefault(p => !beforePids.Contains(p.Id) && !ignoredWrappers.Contains(p.ProcessName))
               ?? (process != null && !process.HasExited ? process : null);

            int initialPid = newProcess?.Id ?? process?.Id ?? 0;
            if (initialPid > 0)
            {
                try
                {
                    var p = Process.GetProcessById(initialPid);
                    if (!p.HasExited)
                    {
                        detectedProcess = p;
                    }
                }
                catch
                {
                    // Launcher stub already exited; fall back to name lookup
                }
            }

            // Fallback: search by process name if PID exited or lacks a main window
            if (detectedProcess == null || string.IsNullOrWhiteSpace(detectedProcess.MainWindowTitle))
            {
                string appName = Path.GetFileNameWithoutExtension(target);
                var matchingProcesses = Process.GetProcessesByName(appName);

                // Prefer the process instance holding an active window
                var processByName = matchingProcesses.FirstOrDefault(p => !string.IsNullOrWhiteSpace(p.MainWindowTitle))
                                 ?? matchingProcesses.FirstOrDefault();

                if (processByName != null)
                {
                    detectedProcess = processByName;
                }
            }

            if (detectedProcess != null)
            {
                int livePid = detectedProcess.Id;
                string procName = detectedProcess.ProcessName;
                string windowTitle = detectedProcess.MainWindowTitle;

                Console.WriteLine($"[LAUNCHED] {procName} (PID: {livePid}, Window: '{windowTitle}')");

                string winInfo = string.IsNullOrWhiteSpace(windowTitle) ? "" : $", Window: \"{windowTitle}\"";
                return new CommandResponse
                {
                    Cmd = target,
                    Msg = $"Application '{procName}' launched successfully.",
                    TerminalOutput = $"[LAUNCHED] {procName} (PID: {livePid}{winInfo})",
                    IsSuccess = true,
                    ExitCode = 0,
                    Pid = livePid.ToString()
                };
            }

            // If neither PID nor Name matched
            return new CommandResponse
            {
                Cmd = target,
                Msg = $"Failed to detect running process for: {target}",
                TerminalError = "Process could not be verified after launch.",
                IsSuccess = false,
                ExitCode = 1,
                Pid = ""
            };
        }
        catch (Exception ex)
        {
            var apps = await SearchServices.SearchApp(target, 10);

            var distinctApps = apps
                .DistinctBy(a => a.Name, StringComparer.OrdinalIgnoreCase)
                .ToList();


            var formattedList = distinctApps.Count > 0
                ? string.Join("\n", distinctApps.Select(a => $"- {a.Name} => {a.Path}"))
                : "No matching applications found on system.";

            return new CommandResponse
            {
                Cmd = body.Application ?? "",
                Msg = $"Application '{target}' not found directly. Found {distinctApps.Count} candidates.",
                TerminalOutput = $"[MATCHING APPLICATIONS FOUND]:\n{formattedList}\n\nPlease call launch_app with the exact path from above.",
                TerminalError = $"Failed to start application '{target}': {ex.Message}",
                IsSuccess = false,
                ExitCode = 1,
                Pid = ""
            };
        }


    }
}