#define MyAppName "Nexus"
#define MyAppVersion "3.1.0"
#define MyAppPublisher "Nexus Team"
#define MyAppURL "https://nexuspcai.vercel.app"
#define MyAppExeName "nexus.exe"

[Setup]
AppId={{9C5E3B81-2244-4F1A-93B2-8F546E829B01}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
AppUpdatesURL={#MyAppURL}

; Destination: Program Files\Nexus (or LocalAppData if user chooses)
DefaultDirName={autopf}\{#MyAppName}
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes

; Strictly require Administrator upfront via standard Windows UAC dialog
PrivilegesRequired=admin

; Output file setup
OutputDir=production
OutputBaseFilename=nexus-setup
SetupIconFile=nexus\assets\nexus.ico
UninstallDisplayIcon={app}\{#MyAppExeName}
Compression=lzma2/max
SolidCompression=yes

; Modern installer style with standard loading progress bar
WizardStyle=modern
DisableWelcomePage=no
DisableDirPage=no

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
; 1. Package all Electron Desktop App files from build_output into {app}
Source: "nexus\build_output\nexus-win32-x64\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
; 2. Package the C# Background Companion Daemon into {app}\resources\nexus-agent.exe
Source: "companion\dist\nexus.exe"; DestDir: "{app}\resources"; DestName: "nexus-agent.exe"; Flags: ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
; 1. Kill any existing running instances before installation completes
Filename: "taskkill.exe"; Parameters: "/F /IM nexus-agent.exe /IM nexus.exe"; Flags: runhidden; StatusMsg: "Preparing installation..."

; 2. Register Elevated Background Daemon Task (Runs with HIGHEST Admin privileges silently)
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -Command ""$a = New-ScheduledTaskAction -Execute '{app}\resources\nexus-agent.exe' -Argument '--service'; $t = New-ScheduledTaskTrigger -AtLogOn; $p = New-ScheduledTaskPrincipal -UserId $env:USERNAME -RunLevel Highest; $s = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Days 365); Register-ScheduledTask -TaskName 'NexusAgent' -Action $a -Trigger $t -Principal $p -Settings $s -Force"""; Flags: runhidden waituntilterminated; StatusMsg: "Configuring Background Agent with Highest Privileges..."

; 2.5 Start Background Agent immediately after installation
Filename: "schtasks.exe"; Parameters: "/run /tn ""NexusAgent"""; Flags: runhidden; StatusMsg: "Starting Background Agent..."

; 3. Register Desktop GUI Tray App Task (Runs in user desktop session on login)
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -Command ""$a = New-ScheduledTaskAction -Execute '{app}\{#MyAppExeName}' -Argument '--hidden'; $t = New-ScheduledTaskTrigger -AtLogOn; $p = New-ScheduledTaskPrincipal -UserId $env:USERNAME; Register-ScheduledTask -TaskName 'NexusDesktopApp' -Action $a -Trigger $t -Principal $p -Force"""; Flags: runhidden waituntilterminated; StatusMsg: "Configuring Desktop App startup..."

; 4. Launch the Nexus Desktop App on the final screen
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
; 1. Clean up any leftover tasks from previous versions
Filename: "schtasks.exe"; Parameters: "/delete /tn ""NexusAgent"" /f"; Flags: runhidden; RunOnceId: "DelAgentTask"
Filename: "schtasks.exe"; Parameters: "/delete /tn ""NexusDesktopApp"" /f"; Flags: runhidden; RunOnceId: "DelDesktopTask"
Filename: "schtasks.exe"; Parameters: "/delete /tn ""NexusBackgroundService"" /f"; Flags: runhidden; RunOnceId: "DelOldServiceTask"

; 2. Force kill any running nexus processes
Filename: "taskkill.exe"; Parameters: "/F /IM nexus-agent.exe /IM nexus.exe"; Flags: runhidden; RunOnceId: "KillNexusProcesses"

; 3. Permanently wipe pairing tokens and local caches
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -Command ""Remove-Item -Path '$env:APPDATA\Nexus', '$env:APPDATA\NexusDesktopApp', '$env:LOCALAPPDATA\NexusDesktopApp' -Recurse -Force -ErrorAction SilentlyContinue"""; Flags: runhidden; RunOnceId: "CleanUserData"
