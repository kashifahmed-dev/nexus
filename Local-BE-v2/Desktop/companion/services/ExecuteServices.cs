namespace Nexus.Agent.Services;

using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Nexus.Agent.Models;
using Nexus.Agent.Services.Tools.Tasks;
using Nexus.Agent.Services.Websocket;
using Porta.Pty;
using Vanara.PInvoke;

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
            var commandPreview = body.Command.Length > 100
                               ? body.Command[..100] + "..."
                               : body.Command;
        _ = ProcessHandler.SendPipeEventAsync("TERMINAL", new { msg = $"Terminal: {body.TaskGoal}", cmd = commandPreview});
        long t1 = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        if (string.IsNullOrWhiteSpace(body.Command))
        {
            long t2 = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            return new CommandResponse
            {
                Cmd = "",
                Msg = $"Command cannot be empty. (Ran {(t2 - t1) / 1000.0} s)",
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
            Cwd = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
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
        int tEnd = 0;
        try
        {
            pty = await PtyProvider.SpawnAsync(options, CancellationToken.None);

            tEnd = new DateTime().Millisecond;
            int pid = pty.Pid;
            currentTaskId = body.TaskId ?? $"task-{pid}";
            TaskService.RegisterTask(currentTaskId, pty);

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

                        TaskService.AppendLogChunk(currentTaskId, chunk);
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
            long t2 = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            if (winner == exitTcs.Task)
            {
                int exitCode = await exitTcs.Task;
                await Task.Delay(150);
                pty.Dispose();
                TaskService.CleanupTask(currentTaskId);
                return new CommandResponse
                {
                    Cmd = body.Command,
                    Msg = (exitCode == 0 ? "Command executed successfully." : "Command failed.") + $" (Ran for {(t2 - t1) / 1000.0}s)",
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
            TaskService.CleanupTask(currentTaskId);
            long t2 = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            return new CommandResponse
            {
                Cmd = body.Command,
                Msg = $"Execution error: {ex.Message} , Ran for ({(t2 - t1) / 1000.0})s ",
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
}