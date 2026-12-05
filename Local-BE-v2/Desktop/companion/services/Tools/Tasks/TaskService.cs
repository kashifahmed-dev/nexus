

using System.Collections.Concurrent;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Nexus.Agent.Models;
using Nexus.Agent.Services.Websocket;
using Porta.Pty;

namespace Nexus.Agent.Services.Tools.Tasks;
public static class TaskService

{

    private delegate Task<CommandResponse?> TaskHandler(JsonNode? cmdNode, string rawCmd);
    private static readonly Dictionary<string, TaskHandler> _taskHandlers = new(StringComparer.OrdinalIgnoreCase)
    {
        ["get_running_tasks"] = (_, raw) => Task.FromResult<CommandResponse?>(GetTasksResponse(raw)),
        ["list_tasks"] = (_, raw) => Task.FromResult<CommandResponse?>(GetTasksResponse(raw)),
        ["peek_task"] = (cmd, _) => Task.FromResult<CommandResponse?>(HandlePeekTask(cmd)),
        ["task_logs"] = (cmd, _) => Task.FromResult<CommandResponse?>(HandlePeekTask(cmd)),
        ["task_input"] = HandleTaskInputAsync,
        ["send_task_input"] = HandleTaskInputAsync,
        ["kill_task"] = (cmd, raw) => Task.FromResult<CommandResponse?>(HandleKillTask(cmd, raw)),
        ["task_kill"] = (cmd, raw) => Task.FromResult<CommandResponse?>(HandleKillTask(cmd, raw)),
    };
    public static Task<CommandResponse?> TryHandleTaskAsync(string action, JsonNode? cmdNode, string rawCmd) =>
        _taskHandlers.TryGetValue(action, out var handler)
            ? handler(cmdNode, rawCmd)
            : Task.FromResult<CommandResponse?>(null);
    //Handlers...
    private static CommandResponse HandlePeekTask(JsonNode? cmdNode)
    {
        var peekParam = (cmdNode as JsonObject)?["param"] as JsonObject;
        string targetTaskId = peekParam?["taskId"] is JsonValue t1 && t1.TryGetValue(out string? s1) ? s1
                            : peekParam?["task_id"] is JsonValue t2 && t2.TryGetValue(out string? s2) ? s2
                            : "";
        int limit = peekParam?["last_lines"] is JsonValue lVal && lVal.TryGetValue(out int n) ? n : 50;
        return PeekTask(targetTaskId, limit);
    }
    public static CommandResponse HandleKillTask(JsonNode? node, string rawCmd = "")
    {
        var obj = node as JsonObject;
        var paramObj = obj?["param"] as JsonObject;

        string? targetId = paramObj?["taskId"] is JsonValue t1 && t1.TryGetValue(out string? s1) ? s1
                         : paramObj?["task_id"] is JsonValue t2 && t2.TryGetValue(out string? s2) ? s2
                         : obj?["taskId"] is JsonValue t3 && t3.TryGetValue(out string? s3) ? s3
                         : obj?["task_id"] is JsonValue t4 && t4.TryGetValue(out string? s4) ? s4
                         : null;

        int? targetPid = paramObj?["pid"] is JsonValue p1 && p1.TryGetValue(out int pid1) ? pid1
                       : obj?["pid"] is JsonValue p2 && p2.TryGetValue(out int pid2) ? pid2
                       : null;

        if (string.IsNullOrWhiteSpace(targetId) && !targetPid.HasValue)
        {
            return new CommandResponse { Cmd = rawCmd, Msg = "taskId or pid is required.", TerminalError = "taskId or pid is required.", IsSuccess = false, ExitCode = 1 };
        }

        bool killed = !string.IsNullOrWhiteSpace(targetId) && KillTask(targetId);
        if (targetPid.HasValue && ProcessLauncher.ActiveProcess.TryRemove(targetPid.Value, out var pProc))
        {
            try { pProc.Kill(entireProcessTree: true); } catch { }
            pProc.Dispose();
            killed = true;
            Console.WriteLine($"[Tasks] Killed background task by PID: {targetPid.Value}");
        }
        if (targetPid.HasValue && !killed)
        {
            killed = KillTask(targetPid.Value.ToString());
        }

        string label = !string.IsNullOrWhiteSpace(targetId) ? targetId : $"PID {targetPid}";
        return new CommandResponse
        {
            Cmd = rawCmd,
            TaskId = targetId,
            Msg = killed ? $"Killed task '{label}'." : $"Task '{label}' was not found running.",
            TerminalOutput = killed ? $"Killed task '{label}'." : "",
            IsSuccess = killed,
            ExitCode = killed ? 0 : 1
        };
    }
    private static async Task<CommandResponse?> HandleTaskInputAsync(JsonNode? cmdNode, string rawCmd)
    {
        var inputParam = (cmdNode as JsonObject)?["param"] as JsonObject;
        string inTaskId = inputParam?["taskId"] is JsonValue tid1 && tid1.TryGetValue(out string? sTid1) ? sTid1
                        : inputParam?["task_id"] is JsonValue tid2 && tid2.TryGetValue(out string? sTid2) ? sTid2
                        : "";
        string? inText = inputParam?["input"] is JsonValue in1 && in1.TryGetValue(out string? sIn1) ? sIn1
                       : inputParam?["inputText"] is JsonValue in2 && in2.TryGetValue(out string? sIn2) ? sIn2
                       : null;
        string? inKey = inputParam?["key"] is JsonValue keyVal && keyVal.TryGetValue(out string? sKey) ? sKey : null;
        bool isRaw = inputParam?["isRaw"] is JsonValue rawVal && rawVal.TryGetValue(out bool bRaw) && bRaw;

        try
        {
            if (string.IsNullOrWhiteSpace(inTaskId))
                throw new ArgumentException("taskId is required.");

            await SendTaskInput(inTaskId, inText, isRaw, inKey);
            await Task.Delay(350); // WHY: Give terminal app a brief window to react & flush stdout before peeking
            var afterPeek = PeekTask(inTaskId, 50);

            return new CommandResponse
            {
                Cmd = rawCmd,
                TaskId = inTaskId,
                Msg = !string.IsNullOrWhiteSpace(inKey)
                    ? $"Sent key '{inKey}' to task '{inTaskId}'. ({afterPeek.Msg})"
                    : $"Sent input to task '{inTaskId}'. ({afterPeek.Msg})",
                TerminalOutput = afterPeek.TerminalOutput,
                TerminalError = afterPeek.TerminalError,
                IsSuccess = true,
                ExitCode = 0, // WHY: Keep tool call non-error even if ctrl_c caused the target process to exit non-zero
                Pid = afterPeek.Pid
            };
        }
        catch (Exception ex)
        {
            return new CommandResponse
            {
                Cmd = rawCmd,
                TaskId = inTaskId,
                Msg = $"Failed to send input: {ex.Message}",
                TerminalError = ex.Message,
                IsSuccess = false,
                ExitCode = 1
            };
        }
    }



    // Mainworking...


    private static readonly ConcurrentQueue<string> FinishedTasksQueue = new();
    public static readonly ConcurrentDictionary<string, TaskHistoryRecord> FinishedTasks = new();
    private static readonly string TaskLogsDir = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
        "Nexus",
        "task_logs"
    );
    private static readonly Lock _evictionLock = new();
    private static readonly JsonSerializerOptions _diskJsonOptions = new() { WriteIndented = true };
    public const int MaxFinishedTasksInRam = 20;

    public static readonly ConcurrentDictionary<string, (string Cmd, string Goal)> TaskMetadata = new();
    public static readonly ConcurrentDictionary<string, ConcurrentQueue<string>> TaskLogBuffers = new();
    public static readonly ConcurrentDictionary<string, IPtyConnection> ActiveTasks = new();
    private static readonly ConcurrentDictionary<string, byte> KilledTasks = new();
    public static void RegisterTask(string taskId, IPtyConnection pty)
    {
        ActiveTasks.TryAdd(taskId, pty);
        TaskLogBuffers.TryAdd(taskId, new ConcurrentQueue<string>());
    }
    public static void AppendLogChunk(string taskId, string chunk)
    {
        if (!TaskLogBuffers.TryGetValue(taskId, out var queue)) return;
        queue.Enqueue(chunk);
        while (queue.Count > 200) queue.TryDequeue(out _);
    }
    public static void CleanupTask(string taskId)
    {
        ActiveTasks.TryRemove(taskId, out _);
        TaskLogBuffers.TryRemove(taskId, out _);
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
            TerminalOutput = ExecuteServices.SanitizeTerminalOutput(outputBuilder.ToString()),
            TerminalError = "",
            IsSuccess = true,
            ExitCode = null,
            Pid = pid.ToString(),
            TaskId = taskId,
            TaskGoal = safeGoal
        };
    }


    private static void SaveTaskToDisk(TaskHistoryRecord record)
    {
        try
        {
            Directory.CreateDirectory(TaskLogsDir);
            string filePath = Path.Combine(TaskLogsDir, $"{record.TaskId}.json");
            string json = JsonSerializer.Serialize(record, _diskJsonOptions);
            File.WriteAllText(filePath, json);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[Tasks] Error saving task {record.TaskId} to disk: {ex.Message}");
        }
    }
    private static void RecordFinishedTask(TaskHistoryRecord record)
    {
        FinishedTasks[record.TaskId] = record;
        FinishedTasksQueue.Enqueue(record.TaskId);
        List<TaskHistoryRecord>? evicted = null;
        // FIFO eviction to Tier 3 (Disk) if RAM capacity > 20
        lock (_evictionLock)
        {
            while (FinishedTasksQueue.Count > MaxFinishedTasksInRam)
            {
                if (FinishedTasksQueue.TryDequeue(out var oldestTaskId))
                {
                    if (FinishedTasks.TryRemove(oldestTaskId, out var removed))
                    {
                        // Spill to disk archive
                        evicted ??= [];
                        evicted.Add(removed);
                    }
                    TaskLogBuffers.TryRemove(oldestTaskId, out _);

                    TaskMetadata.TryRemove(oldestTaskId, out _);
                }
            }
        }
        if (evicted != null)
        {
            foreach (var item in evicted) SaveTaskToDisk(item);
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

    public static async Task TaskWatcher(IPtyConnection pty, string currentTaskId, int pid, StringBuilder outputBuilder, TaskCompletionSource<int> exitTcs, bool isDaemon)
    {
        string type = isDaemon ? "daemon_stopped" : "task_finished";
        string taskId = currentTaskId;
        int exitCode;
        bool crashed;
        string status = "completed";
        string terminalOutput = "";
        string terminalError = "";
        try
        {

            int finalExit = await exitTcs.Task;
            await Task.Delay(100);

            ActiveTasks.TryRemove(currentTaskId, out _);

            bool wasKilled = KilledTasks.TryRemove(currentTaskId, out _);
            exitCode = wasKilled ? -1 : finalExit;
            crashed = !wasKilled && finalExit != 0;
            status = wasKilled ? "killed" : (crashed ? "failed" : "completed");
            // Take the last ~40 lines so we don't flood the AI with thousands of progress bar lines
            string fullSanitized = ExecuteServices.SanitizeTerminalOutput(outputBuilder.ToString());
            var lines = fullSanitized.Split(["\r\n", "\n"], StringSplitOptions.None);
            terminalOutput = string.Join("\n", lines.TakeLast(40));

            // Tier 2: Record in FinishedTasks RAM Ring Buffer
            if (!wasKilled)
            {
                string cmd = TaskMetadata.TryGetValue(currentTaskId, out var meta) ? meta.Cmd : "";
                string goal = TaskMetadata.TryGetValue(currentTaskId, out var meta2) ? meta2.Goal : "No Goal Defined";
                RecordFinishedTask(new TaskHistoryRecord
                {
                    TaskId = currentTaskId,
                    Pid = pid,
                    Cmd = cmd,
                    Goal = goal,
                    Status = status,
                    ExitCode = finalExit,
                    TerminalOutput = fullSanitized,
                    TerminalError = "",
                    FinishedAt = DateTime.UtcNow
                });
            }
        }
        catch (Exception ex)
        {
            exitCode = 1;
            crashed = true;
            status = "failed";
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
                TerminalOutput = ExecuteServices.SanitizeTerminalOutput(outputBuilder.ToString()),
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
            status,
            terminalOutput,
            terminalError
        });
        pty.Dispose();
    }
    public static CommandResponse GetTasksResponse(string rawCmd)
    {
        var liveTasks = ActiveTasks.Select(kvp => new
        {
            taskId = kvp.Key,
            pid = kvp.Value.Pid,
            cmd = TaskMetadata.TryGetValue(kvp.Key, out var meta) ? meta.Cmd : "",
            goal = TaskMetadata.TryGetValue(kvp.Key, out var meta2) ? meta2.Goal : "No Goal Defined",
            isRunning = true,
            status = "running",
            exitCode = (int?)null
        }).ToList();

        var recentTasks = FinishedTasks.Values.Select(f => new
        {
            taskId = f.TaskId,
            pid = f.Pid,
            cmd = f.Cmd,
            goal = f.Goal,
            isRunning = false,
            status = f.Status,
            exitCode = f.ExitCode
        }).ToList();

        var allTasks = liveTasks.Concat(recentTasks).ToList();

        return new CommandResponse
        {
            Cmd = rawCmd,
            Msg = $"Found {liveTasks.Count} active task(s) and {recentTasks.Count} recent task(s).",
            TerminalOutput = JsonSerializer.Serialize(allTasks, WebSocketClientService._jsonOptions),
            IsSuccess = true,
            ExitCode = 0
        };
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
                TerminalOutput = ExecuteServices.SanitizeTerminalOutput(combinedOutput),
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
        await pty.WriterStream.WriteAsync(bytes);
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
            KilledTasks[matchedTaskId] = 1;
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
                    KilledTasks[matchedTaskId] = 1;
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
                currentLogs = ExecuteServices.SanitizeTerminalOutput(string.Join("", buf.ToArray()));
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
}