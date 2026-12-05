using System.Collections.Concurrent;
using System.Diagnostics;
using Nexus.Agent.Models;
namespace Nexus.Agent.Services;

public static class ProcessLauncher
{

    public static readonly ConcurrentDictionary<int, Process> ActiveProcess = new();

    public static async Task<List<AppProcess>> LaunchAndDetectAsync(
       ProcessStartInfo psi,
       int maxAttempts = 10,
       int delayMs = 500,
       HashSet<string>? ignoredNames = null)
    {
        var beforePids = Process.GetProcesses().Select(p => p.Id).ToHashSet();
        using var launcher = Process.Start(psi);
        var detectedList = new List<AppProcess>();
        for (int i = 0; i < maxAttempts; i++)
        {
            await Task.Delay(delayMs);
            var currentPids = Process.GetProcesses().Select(p => p.Id).ToHashSet();
            var newPids = currentPids.Except(beforePids).ToList();
            foreach (int pid in newPids)
            {
                try
                {
                    Process p = Process.GetProcessById(pid);
                    if (ignoredNames != null && ignoredNames.Contains(p.ProcessName))
                    {
                        continue;
                    }
                    if (!detectedList.Any(d => d.Pid == pid))
                    {
                        detectedList.Add(new AppProcess(p.ProcessName, pid, p.MainWindowTitle));
                    }
                }
                catch (ArgumentException) { }
            }
            if (detectedList.Count > 0) break;

        }
        return detectedList;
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