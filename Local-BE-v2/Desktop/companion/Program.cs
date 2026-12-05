using System.Runtime.InteropServices;
using Nexus.Agent.Services;
using Nexus.Agent.Services.Websocket;
using Nexus.Agent.Services.Websocket.Helpers;
#if !DEBUG
[DllImport("kernel32.dll")]
static extern bool FreeConsole();
FreeConsole(); // Run silently when packaged for production
#endif
if (args.Contains("--unpair", StringComparer.OrdinalIgnoreCase))
{
    Environment.ExitCode = await AuthClient.UnpairOnUninstallAsync() ? 0 : 1;
    return;
}
// 1. Single-instance lock so two agents never clash on the Named Pipe
using var singleInstance = new Mutex(true, @"Local\NexusDesktopAgentMutex", out bool isNew);
if (!isNew) return;

// 2. Start Named Pipe IPC server for Electron (\\.\pipe\NexusAgentPipe)
_ = Task.Run(ProcessHandler.StartAsync);

// 3. Start lightweight .NET 10 background host (Cloud WebSocket client)
var builder = Host.CreateApplicationBuilder(args);
builder.Logging.SetMinimumLevel(LogLevel.Warning);
builder.Services.AddHostedService<WebSocketClientService>();

var host = builder.Build();
await host.RunAsync();