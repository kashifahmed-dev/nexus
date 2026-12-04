namespace Nexus.Agent.Services;

using System.Collections.Concurrent;
using System.Diagnostics;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.VisualBasic;
using Nexus.Agent.Models;
using Nexus.Agent.Services.Tools.Tasks;
using Nexus.Agent.Services.Websocket;
using Porta.Pty;

public static class ExecuteServices
{
    public const int threshold = 5000;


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
            TaskService.ActiveTasks.TryAdd(currentTaskId, pty);
            TaskService.TaskLogBuffers.TryAdd(currentTaskId, new ConcurrentQueue<string>());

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

                        var queue = TaskService.TaskLogBuffers.GetOrAdd(currentTaskId, _ => new ConcurrentQueue<string>());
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
                return TaskService.TaskManager("daemon", body.Command, pty, currentTaskId, outputBuilder, exitTcs, body.TaskGoal);
            }

            // 1.5s threshold race (<1.5s returns synchronously to AI; >1.5s promotes to background task)
            Task winner = await Task.WhenAny(exitTcs.Task, Task.Delay(threshold));

            if (winner == exitTcs.Task)
            {
                int exitCode = await exitTcs.Task;
                await Task.Delay(150);
                TaskService.ActiveTasks.TryRemove(currentTaskId, out _);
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

            return TaskService.TaskManager("event", body.Command, pty, currentTaskId, outputBuilder, exitTcs, body.TaskGoal);
        }
        catch (Exception ex)
        {
            try { pty?.Kill(); } catch { }
            pty?.Dispose();
            TaskService.ActiveTasks.TryRemove(currentTaskId, out _);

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