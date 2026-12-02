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
UsedUserAreasWarning=no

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

[Code]
// Before installing files: kill existing processes and stop kernel driver to avoid "file in use" locks
function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  ResultCode: Integer;
begin
  Exec('taskkill.exe', '/F /IM nexus-agent.exe /IM nexus.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('cmd.exe', '/c sc.exe stop R0nexus-agent & sc.exe delete R0nexus-agent & sc.exe stop R0nexus & sc.exe delete R0nexus', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Sleep(600);
  Result := '';
end;

// Before uninstalling files: kill existing processes and stop kernel driver so nexus-agent.sys is released
procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var
  ResultCode: Integer;
begin
  if CurUninstallStep = usUninstall then
  begin
    Exec('taskkill.exe', '/F /IM nexus-agent.exe /IM nexus.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
    Exec('cmd.exe', '/c sc.exe stop R0nexus-agent & sc.exe delete R0nexus-agent & sc.exe stop R0nexus & sc.exe delete R0nexus', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
    Sleep(600);
  end;
end;

[Run]
; 1. Register Elevated Background Daemon Task (Runs with HIGHEST Admin privileges silently)
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -Command ""$a = New-ScheduledTaskAction -Execute '{app}\resources\nexus-agent.exe' -Argument '--service'; $t = New-ScheduledTaskTrigger -AtLogOn; $p = New-ScheduledTaskPrincipal -UserId $env:USERNAME -RunLevel Highest; $s = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Days 365); Register-ScheduledTask -TaskName 'NexusAgent' -Action $a -Trigger $t -Principal $p -Settings $s -Force"""; Flags: runhidden waituntilterminated; StatusMsg: "Configuring Background Agent with Highest Privileges..."

; 2. Start Background Agent immediately after installation
Filename: "schtasks.exe"; Parameters: "/run /tn ""NexusAgent"""; Flags: runhidden; StatusMsg: "Starting Background Agent..."

; 3. Register Desktop GUI Tray App Task (Runs in user desktop session on login)
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -Command ""$a = New-ScheduledTaskAction -Execute '{app}\{#MyAppExeName}' -Argument '--hidden'; $t = New-ScheduledTaskTrigger -AtLogOn; $p = New-ScheduledTaskPrincipal -UserId $env:USERNAME; Register-ScheduledTask -TaskName 'NexusDesktopApp' -Action $a -Trigger $t -Principal $p -Force"""; Flags: runhidden waituntilterminated; StatusMsg: "Configuring Desktop App startup..."

; 4. Launch the Nexus Desktop App on the final screen
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
; 1. Force kill any running nexus processes first
Filename: "taskkill.exe"; Parameters: "/F /IM nexus-agent.exe /IM nexus.exe"; Flags: runhidden; RunOnceId: "KillNexusProcesses"

; 2. Stop and delete kernel driver services to release file locks on nexus-agent.sys
Filename: "cmd.exe"; Parameters: "/c sc.exe stop R0nexus-agent & sc.exe delete R0nexus-agent & sc.exe stop R0nexus & sc.exe delete R0nexus"; Flags: runhidden; RunOnceId: "StopKernelDrivers"

; 3. Clean up scheduled tasks
Filename: "schtasks.exe"; Parameters: "/delete /tn ""NexusAgent"" /f"; Flags: runhidden; RunOnceId: "DelAgentTask"
Filename: "schtasks.exe"; Parameters: "/delete /tn ""NexusDesktopApp"" /f"; Flags: runhidden; RunOnceId: "DelDesktopTask"
Filename: "schtasks.exe"; Parameters: "/delete /tn ""NexusBackgroundService"" /f"; Flags: runhidden; RunOnceId: "DelOldServiceTask"

; 4. Clean Nexus from Windows User and System PATH environment variables
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -Command ""$u = [Environment]::GetEnvironmentVariable('Path', 'User'); if ($u) {{ $c = ($u -split ';' | Where-Object {{ $_ -and $_ -notlike '*Nexus*' }}) -join ';'; [Environment]::SetEnvironmentVariable('Path', $c, 'User') }}; $m = [Environment]::GetEnvironmentVariable('Path', 'Machine'); if ($m) {{ $cm = ($m -split ';' | Where-Object {{ $_ -and $_ -notlike '*Nexus*' }}) -join ';'; [Environment]::SetEnvironmentVariable('Path', $cm, 'Machine') }}"""; Flags: runhidden; RunOnceId: "CleanNexusPath"

; 5. Wipe user AppData pairing tokens and caches across all user profiles
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -Command ""Get-ChildItem -Path 'C:\Users' -Directory | ForEach-Object {{ $u = $_.FullName; Remove-Item -Path """"$u\AppData\Roaming\Nexus"""", """"$u\AppData\Roaming\NexusDesktopApp"""", """"$u\AppData\Local\NexusDesktopApp"""", """"$u\AppData\Local\Programs\Nexus"""" , """"$u\AppData\Local\Nexus"""" -Recurse -Force -ErrorAction SilentlyContinue }}"""; Flags: runhidden; RunOnceId: "CleanUserDataProfiles"

[UninstallDelete]
Type: filesandordirs; Name: "{userappdata}\Nexus"
Type: filesandordirs; Name: "{localappdata}\Nexus"
Type: filesandordirs; Name: "{userappdata}\NexusDesktopApp"
Type: filesandordirs; Name: "{localappdata}\NexusDesktopApp"
Type: filesandordirs; Name: "{localappdata}\Programs\Nexus"
Type: filesandordirs; Name: "{app}"
