using System.Collections.Concurrent;
using Porta.Pty;
using System.Text.Json.Serialization;
namespace Nexus.Agent.Models;

public class RunCommandDto
{
    public string Command { get; set; } = "";
    public int TimeoutSeconds { get; set; } = 0;
    public bool IsDaemon { get; set; } = false;
    public string? TaskId { get; set; }
    public string? TaskGoal { get; set; } = "No Goal Defined";
}
public class StartAppDto
{
    public string Application { get; set; } = "";
    public string? Arguments { get; set; } = "";
}
public class CommandResponse
{
    public string Cmd { get; set; } = "";
    public string Msg { get; set; } = "";
    public string TerminalOutput { get; set; } = "";
    public string TerminalError { get; set; } = "";
    public bool IsSuccess { get; set; }
    public string? Pid { get; set; }
    public string? VerifiedStatus { get; set; }
    public int? ExitCode { get; set; }
    public string? ImageBase64 { get; set; }
    public string? ImageId { get; set; }
    public List<string>? Images { get; set; }
    public bool IsBackground => !ExitCode.HasValue && !string.IsNullOrEmpty(TaskId);
    public string? TaskId { get; set; }
    public string? TaskGoal { get; set; } = "No Goal Defined";
}

public class AppProcess(string name, int pid, string title)
{
    public string Name { get; } = name;
    public int Pid { get; } = pid;
    public string Title { get; } = title;
}

public class TaskInput
{
    public string Input { get; set; } = string.Empty;
    public bool IsRaw { get; set; } = false;
}

public class RunningTask
{
    public required string TaskId { get; set; }
    public required int Pid { get; set; }
    public required string Command { get; set; }
    public required IPtyConnection Pty { get; set; }
    public string Goal { get; set; } = "No Goal Defined";
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public ConcurrentQueue<string> LogBuffer { get; set; } = new();
    public TaskCompletionSource<int> ExitTcs { get; set; } = new(TaskCreationOptions.RunContinuationsAsynchronously);
    public int? ExitCode { get; set; }
    public bool IsRunning => !ExitCode.HasValue;
}

public class TaskHistoryRecord
{
    public string TaskId { get; set; } = string.Empty;
    public int Pid { get; set; }
    public string Cmd { get; set; } = string.Empty;
    public string Goal { get; set; } = "No Goal Defined";
    public string Status { get; set; } = "completed"; // "running", "completed", "failed", "killed"
    public int? ExitCode { get; set; }
    public string TerminalOutput { get; set; } = string.Empty;
    public string TerminalError { get; set; } = string.Empty;
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public DateTime? FinishedAt { get; set; } = DateTime.UtcNow;
}
public record SearchAppParams(string? Name, string? AppName, string? Extension);
public record SearchParams(
    // Why: CaseInsensitive matches "Name"->"name", NOT underscore "expected_name"
    [property: JsonPropertyName("expected_name")] string? ExpectedName,
    string? Name,
    string? Path,
    string? Type,
    bool IsDeepSearch = false,
    string[]? Extensions = null,
    string? Extension = null
);