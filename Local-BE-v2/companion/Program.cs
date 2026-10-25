using System.Diagnostics;
using Nexus.Agent.Models;
using System.Text.Json;
using Nexus.Agent.Services;
using System.Collections.Concurrent;
using System.Net.WebSockets;
using System.Text;
using Microsoft.Extensions.Hosting;
using System.Runtime.InteropServices;


// If running as background service, immediately detach and destroy the console


// 2. FIRST: If running from Downloads / outside install dir, run the installer popup!

#if !DEBUG

[DllImport("kernel32.dll")]
static extern bool AttachConsole(int dwProcessId);

[DllImport("kernel32.dll")]
static extern bool FreeConsole();

const int ATTACH_PARENT_PROCESS = -1;

// If executed as background service, detach and destroy console to run silently without terminal pollution.
// Otherwise, attach to existing parent terminal so 'nexus --help' / 'nexus --version' prints normally.
if (args.Contains("--service", StringComparer.OrdinalIgnoreCase))
{
    FreeConsole();
}
else
{
    AttachConsole(ATTACH_PARENT_PROCESS);
}

// Allow read-only CLI commands (--version, --help) without elevation or install check
if (args.Length > 0)
{
    string cmd = args[0].ToLowerInvariant();
    if (cmd is "--version" or "-v")
    {
        Console.WriteLine("Nexus Companion Agent v2.6.1 (x64 Windows)");
        return;
    }

    if (cmd is "--help" or "-h" or "/?")
    {
        Console.WriteLine("==================================================");
        Console.WriteLine("   Nexus Companion Agent v2.6.1 (x64 Windows)");
        Console.WriteLine("   Pairing Dashboard: http://localhost:4100/");
        Console.WriteLine("==================================================");
        Console.WriteLine();
        Console.WriteLine("Commands:");
        Console.WriteLine("  nexus --start          : Start background agent");
        Console.WriteLine("  nexus --stop           : Stop background agent");
        Console.WriteLine("  nexus --install   (-i) : Install & register background service");
        Console.WriteLine("  nexus --uninstall (-u) : Remove & clean files");
        Console.WriteLine("  nexus --version   (-v) : Print current version");
        Console.WriteLine("  nexus --help      (-h) : Show this help message");
        return;
    }
}

#endif

// 3. Handle CLI Commands (if user passed any arguments)
if (args.Length > 0)
{
    string command = args[0].ToLowerInvariant();

    if (command is "--install" or "-i")
    {
        SetupServices.EnsureElevated(args);
        await SetupServices.InstallAsync();
        return;
    }

    if (command is "--uninstall" or "-u")
    {
        SetupServices.EnsureElevated(args);
        await SetupServices.UninstallAsync();
        return;
    }

    if (command is "--stop")
    {
        SetupServices.EnsureElevated(args);
        SetupServices.StopRunningInstances();
        Console.WriteLine("[Nexus] All running instances stopped.");
        return;
    }

    if (command is "--start")
    {
        SetupServices.EnsureElevated(args);
        var running = Process.GetProcessesByName("nexus").FirstOrDefault(p => p.Id != Environment.ProcessId);
        if (running != null)
        {
            Console.WriteLine($"[Nexus] Nexus is already running in the background (PID: {running.Id}).");
            Console.WriteLine("Dashboard: http://localhost:4100/");
            return;
        }

        // Try launching via the scheduled task (starts with HIGHEST admin privileges silently)
        var taskProc = Process.Start(new ProcessStartInfo
        {
            FileName = "schtasks.exe",
            Arguments = $"/run /tn \"{SetupServices.TaskName}\"",
            CreateNoWindow = true,
            UseShellExecute = false
        });
        taskProc?.WaitForExit(3000);

        if (taskProc?.ExitCode == 0)
        {
            Console.WriteLine("[Nexus] Started Nexus background agent on http://localhost:4100/");
            return;
        }

        // Fallback: direct start with elevation if not installed via task
        // SetupServices.EnsureElevated(args);

        Process.Start(new ProcessStartInfo
        {
            FileName = SetupServices.TargetExePath,
            Arguments = "--service",
            CreateNoWindow = true,
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true
        });
        Console.WriteLine("[Nexus] Started Nexus background agent on http://localhost:4100/");
        return;
    }

    if (command is "--version" or "-v")
    {
        Console.WriteLine("Nexus Companion Agent v2.6.1 (x64 Windows)");
        return;
    }

    if (command is "--service")
    {
        // SetupServices.EnsureElevated(args);
        // Internal flag: proceed to start the web server!
    }
    else
    {
        // Unknown flag or --help: show clean help menu and exit!
        Console.WriteLine("==================================================");
        Console.WriteLine("   Nexus Companion Agent v2.6.1 (x64 Windows)");
        Console.WriteLine("   Pairing Dashboard: http://localhost:4100/");
        Console.WriteLine("==================================================");
        Console.WriteLine();
        Console.WriteLine("Commands:");
        Console.WriteLine("  nexus --start          : Start background agent");
        Console.WriteLine("  nexus --stop           : Stop background agent");
        Console.WriteLine("  nexus --install   (-i) : Install & register background service");
        Console.WriteLine("  nexus --uninstall (-u) : Remove & clean files");
        Console.WriteLine("  nexus --version   (-v) : Print current version");
        Console.WriteLine("  nexus --help      (-h) : Show this help message");
        return;
    }
}
else
{
    // 4. User typed just "nexus" in terminal with NO flags, or double-clicked:
    if (!SetupServices.IsInstalled())
    {
        Console.WriteLine("==================================================");
        Console.WriteLine("   Nexus Companion Agent - First-Time Setup");
        Console.WriteLine("==================================================");
        Console.WriteLine();
        Console.WriteLine("[*] Starting installation & registering background service...");
        SetupServices.EnsureElevated(["--install"]);
        await SetupServices.InstallAsync();
        return;
    }

    var running = Process.GetProcessesByName("nexus").FirstOrDefault(p => p.Id != Environment.ProcessId);
    if (running != null)
    {
        Console.WriteLine($"[Nexus] Already running in the background (PID: {running.Id}).");
        Console.WriteLine("Pairing Dashboard: http://localhost:4100/");
        Console.WriteLine("Type 'nexus --help' for commands, or 'nexus --stop' to terminate.");
    }
    else
    {
        Console.WriteLine("[Nexus] Agent is currently stopped.");
        Console.WriteLine("Run 'nexus --start' to start in background, or 'nexus --help' for options.");
    }
    return;
}


// 5. RUN THE WEB SERVER (Runs when --service is passed or when launched as service)
// Only the dedicated background daemon is allowed to run the server
if (!args.Contains("--service", StringComparer.OrdinalIgnoreCase))
{
    return;
}
_ = Task.Run(ProcessHandler.StartAsync);

// // Start Named Pipe server in background for Electron IPC

var builder = WebApplication.CreateBuilder(args);
builder.Logging.SetMinimumLevel(LogLevel.Warning); // Silence all internal HTTP ping spam!
builder.Services.AddHostedService<WebSocketClientService>();
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseCors();
app.UseWebSockets();

// 2. Health & Status Endpoints
app.MapGet("/", () => Results.Ok(new { success = true, name = "Nexus Agent", version = "3.0.0" }));
app.MapGet("/status", () => Results.Ok(new { success = true, isConnected = DeviceStateManager.IsConnectedToBackend, isServiceEnabled = DeviceStateManager.IsServiceEnabled }));

// 3. Execution & LAN Workbench Endpoints
app.MapPost("/test-cmd", async (RunCommandDto body) =>
{
    var response = await ExecuteServices.RunAsync(body);
    return Results.Ok(response);
});
app.MapPost("/test-search_app", async (JsonElement body) =>
{
    string searchToken = body.GetProperty("searchToken").ToString();
    int maxResult = body.TryGetProperty("maxResult", out var mr) ? int.Parse(mr.ToString()) : 10;
    string? extension = body.TryGetProperty("extension", out var ext) ? ext.GetString() : null;

    var response = await SearchServices.SearchApp(searchToken, maxResult, extension);
    return Results.Ok(response);
});

app.MapPost("/test-search", async (JsonElement body) =>
{
    string searchToken = body.GetProperty("searchToken").ToString();
    int maxResult = body.TryGetProperty("maxResult", out var mr) ? int.Parse(mr.ToString()) : 10;
    string type = body.TryGetProperty("type", out var t) ? t.ToString() : "both";
    SearchType searchType = type.ToLower() switch
    {
        "file" => SearchType.File,
        "folder" => SearchType.Folder,
        _ => SearchType.Both
    };

    HashSet<string>? exts = null;
    if (body.TryGetProperty("extension", out var ext) && !string.IsNullOrWhiteSpace(ext.GetString()))
    {
        exts = [ext.GetString()!];
    }

    var response = await SearchServices.Search(searchType, searchToken, maxResult, extensions: exts);
    return Results.Ok(response);
});
app.MapPost("/test-startApplication", async (StartAppDto body) =>
{
    var response = await ExecuteServices.StartApplication(body);
    return Results.Ok(response);
});

app.MapGet("/api/tasks/{taskId}/logs", (string taskId, int lines = 50) =>
{
    var response = ExecuteServices.PeekTask(taskId, lines);
    return Results.Ok(response);
});
app.MapPost("/api/tasks/{taskId}/stdin", async (string taskId, TaskInput body) =>
{
    try
    {
        await ExecuteServices.SendTaskInput(taskId, body.Input, body.IsRaw);
        return Results.Ok(new { success = true, taskId, message = "Input sent successfully." });
    }
    catch (Exception ex)
    {
        return Results.BadRequest(new { success = false, message = ex.Message });
    }
});

app.MapPost("/kill/{pid:int}", (int pid) =>
{
    bool killed = ExecuteServices.KillTask(pid.ToString());
    if (ProcessLauncher.ActiveProcess.TryRemove(pid, out var proc))
    {
        try { proc.Kill(entireProcessTree: true); } catch { }
        proc.Dispose();
        killed = true;
    }
    if (killed)
    {
        return Results.Ok(new { success = true, message = $"Process {pid} terminated." });
    }
    return Results.NotFound(new { success = false, message = $"PID {pid} not found in active processes." });
});


app.MapGet("/system-info", () => Results.Content(SystemInfoService.GetSystemInfoJson(), "application/json"));
app.MapGet("/capture-screen", () =>
{
    var (success, base64, msg) = CaptureScreenShots.CaptureScreen();
    return Results.Ok(new { success, imageBase64 = base64, message = msg });
});

app.Run();