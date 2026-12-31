#define MyAppName "Nexus"
#define MyAppVersion "4.3.1"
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
MinVersion=10.0.17763
UsedUserAreasWarning=no
ChangesEnvironment=yes
ArchitecturesInstallIn64BitMode=x64compatible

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
; 2. Package the C# Background Service Daemon into {app}\resources\nexus-service.exe
Source: "companion\dist\nexus.exe"; DestDir: "{app}\resources"; DestName: "nexus-service.exe"; Flags: ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Registry]
; Register Electron tray UI on startup for the current user (managed cleanly via Settings -> Launch on startup)
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "NexusDesktopApp"; ValueData: """{app}\{#MyAppExeName}"" --hidden"; Flags: uninsdeletevalue

[Code]
var
  ShouldWipeUserData: Boolean;
  UnpairFailed: Boolean;

function XmlEscape(const S: string): string;
begin
  Result := S;
  StringChangeEx(Result, '&', '&amp;', True);
  StringChangeEx(Result, '<', '&lt;', True);
  StringChangeEx(Result, '>', '&gt;', True);
  StringChangeEx(Result, '"', '&quot;', True);
  StringChangeEx(Result, '''', '&apos;', True);
end;

procedure KillNexusProcessesAndDrivers();
var
  ResultCode: Integer;
begin
  Exec('taskkill.exe', '/F /IM nexus-service.exe /IM nexus-agent.exe /IM nexus.exe', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('cmd.exe', '/c sc.exe stop R0nexus-service & sc.exe delete R0nexus-service & sc.exe stop R0nexus-agent & sc.exe delete R0nexus-agent & sc.exe stop R0nexus & sc.exe delete R0nexus', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Sleep(600);
end;

procedure DeleteScheduledTask(const TaskName: string);
var
  TaskService, TaskFolder: Variant;
  ResultCode: Integer;
begin
  try
    TaskService := CreateOleObject('Schedule.Service');
    TaskService.Connect();
    TaskFolder := TaskService.GetFolder('\');
    TaskFolder.DeleteTask(TaskName, 0);
  except
    Exec('schtasks.exe', '/delete /tn "' + TaskName + '" /f', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  end;
end;

procedure RegisterNexusAgentTask();
var
  TaskService, TaskFolder, SddlVar: Variant;
  DomainName, UserName, UserId, AgentExe, XmlText: string;
begin
  DomainName := GetEnv('USERDOMAIN');
  UserName := GetUserNameString();
  if (DomainName <> '') and (CompareText(DomainName, UserName) <> 0) then
    UserId := DomainName + '\' + UserName
  else
    UserId := UserName;

  AgentExe := ExpandConstant('{app}\resources\nexus-service.exe');

  XmlText :=
    '<?xml version="1.0" encoding="UTF-16"?>' + #13#10 +
    '<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">' + #13#10 +
    '  <RegistrationInfo>' + #13#10 +
    '    <Description>Nexus Desktop Companion Background Agent</Description>' + #13#10 +
    '  </RegistrationInfo>' + #13#10 +
    '  <Triggers>' + #13#10 +
    '    <LogonTrigger>' + #13#10 +
    '      <Enabled>true</Enabled>' + #13#10 +
    '      <UserId>' + XmlEscape(UserId) + '</UserId>' + #13#10 +
    '    </LogonTrigger>' + #13#10 +
    '  </Triggers>' + #13#10 +
    '  <Principals>' + #13#10 +
    '    <Principal id="Author">' + #13#10 +
    '      <UserId>' + XmlEscape(UserId) + '</UserId>' + #13#10 +
    '      <LogonType>InteractiveToken</LogonType>' + #13#10 +
    '      <RunLevel>HighestAvailable</RunLevel>' + #13#10 +
    '    </Principal>' + #13#10 +
    '  </Principals>' + #13#10 +
    '  <Settings>' + #13#10 +
    '    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>' + #13#10 +
    '    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>' + #13#10 +
    '    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>' + #13#10 +
    '    <AllowHardTerminate>true</AllowHardTerminate>' + #13#10 +
    '    <StartWhenAvailable>true</StartWhenAvailable>' + #13#10 +
    '    <RunOnlyIfNetworkAvailable>false</RunOnlyIfNetworkAvailable>' + #13#10 +
    '    <AllowStartOnDemand>true</AllowStartOnDemand>' + #13#10 +
    '    <Enabled>true</Enabled>' + #13#10 +
    '    <Hidden>false</Hidden>' + #13#10 +
    '    <ExecutionTimeLimit>PT0S</ExecutionTimeLimit>' + #13#10 +
    '    <RestartOnFailure>' + #13#10 +
    '      <Interval>PT1M</Interval>' + #13#10 +
    '      <Count>3</Count>' + #13#10 +
    '    </RestartOnFailure>' + #13#10 +
    '  </Settings>' + #13#10 +
    '  <Actions Context="Author">' + #13#10 +
    '    <Exec>' + #13#10 +
    '      <Command>' + XmlEscape(AgentExe) + '</Command>' + #13#10 +
    '      <Arguments>--service</Arguments>' + #13#10 +
    '    </Exec>' + #13#10 +
    '  </Actions>' + #13#10 +
    '</Task>';

  // Grant SYSTEM + Administrators full control, and Interactive Users Read+Execute (GRGX)
  // so the standard Electron tray app can wake NexusAgent cleanly without UAC prompts.
  SddlVar := 'D:(A;;FA;;;BA)(A;;FA;;;SY)(A;;GRGX;;;IU)';

  try
    TaskService := CreateOleObject('Schedule.Service');
    TaskService.Connect();
    TaskFolder := TaskService.GetFolder('\');
    TaskFolder.RegisterTask('NexusAgent', XmlText, 6, '', '', 3, SddlVar);
  except
    RaiseException('Failed to register NexusAgent background task: ' + GetExceptionMessage);
  end;
end;

procedure RemoveNexusFromPathHive(RootKey: Integer; const SubKey: string);
var
  OrigPath, Remaining, Entry, LowerEntry, NewPath: string;
  SemiPos: Integer;
  Changed: Boolean;
begin
  if not RegQueryStringValue(RootKey, SubKey, 'Path', OrigPath) then
    Exit;

  Remaining := OrigPath;
  NewPath := '';
  Changed := False;

  while Remaining <> '' do
  begin
    SemiPos := Pos(';', Remaining);
    if SemiPos > 0 then
    begin
      Entry := Trim(Copy(Remaining, 1, SemiPos - 1));
      Delete(Remaining, 1, SemiPos);
    end
    else
    begin
      Entry := Trim(Remaining);
      Remaining := '';
    end;

    if Entry = '' then
      Continue;

    LowerEntry := LowerCase(Entry);
    if (Pos('\nexus', LowerEntry) > 0) or (Pos('/nexus', LowerEntry) > 0) or (LowerEntry = 'nexus') then
    begin
      Changed := True;
      Continue;
    end;

    if NewPath <> '' then
      NewPath := NewPath + ';' + Entry
    else
      NewPath := Entry;
  end;

  if Changed then
    RegWriteExpandStringValue(RootKey, SubKey, 'Path', NewPath);
end;

procedure CleanNexusPath();
begin
  RemoveNexusFromPathHive(HKEY_CURRENT_USER, 'Environment');
  RemoveNexusFromPathHive(HKEY_LOCAL_MACHINE, 'SYSTEM\CurrentControlSet\Control\Session Manager\Environment');
end;

procedure WipeUserDataDir(const BaseDir: string);
begin
  if DirExists(BaseDir) then
    DelTree(BaseDir, True, True, True);
end;

procedure CleanUserDataProfiles();
var
  UsersRoot, ProfileDir: string;
  FindRec: TFindRec;
begin
  WipeUserDataDir(ExpandConstant('{localappdata}\Nexus'));
  WipeUserDataDir(ExpandConstant('{userappdata}\Nexus'));
  WipeUserDataDir(ExpandConstant('{localappdata}\NexusDesktopApp'));
  WipeUserDataDir(ExpandConstant('{userappdata}\NexusDesktopApp'));
  WipeUserDataDir(ExpandConstant('{localappdata}\Programs\Nexus'));

  UsersRoot := GetEnv('SystemDrive') + '\Users';
  if UsersRoot = '\Users' then
    UsersRoot := 'C:\Users';

  if FindFirst(UsersRoot + '\*', FindRec) then
  begin
    try
      repeat
        if ((FindRec.Attributes and FILE_ATTRIBUTE_DIRECTORY) <> 0) and
           (FindRec.Name <> '.') and (FindRec.Name <> '..') and
           (LowerCase(FindRec.Name) <> 'public') and
           (LowerCase(FindRec.Name) <> 'default') and
           (LowerCase(FindRec.Name) <> 'all users') then
        begin
          ProfileDir := UsersRoot + '\' + FindRec.Name;
          WipeUserDataDir(ProfileDir + '\AppData\Local\Nexus');
          WipeUserDataDir(ProfileDir + '\AppData\Roaming\Nexus');
          WipeUserDataDir(ProfileDir + '\AppData\Local\NexusDesktopApp');
          WipeUserDataDir(ProfileDir + '\AppData\Roaming\NexusDesktopApp');
          WipeUserDataDir(ProfileDir + '\AppData\Local\Programs\Nexus');
        end;
      until not FindNext(FindRec);
    finally
      FindClose(FindRec);
    end;
  end;
end;

// Before installing files: stop existing processes and kernel drivers to avoid file locks
function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  KillNexusProcessesAndDrivers();
  Result := '';
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssPostInstall then
  begin
    // Remove legacy startup scheduled tasks replaced by HKCU\Run and NexusAgent
    DeleteScheduledTask('NexusDesktopApp');
    DeleteScheduledTask('NexusBackgroundService');

    // Clear any stale Windows StartupApproved disable flags on fresh install
    RegDeleteValue(HKEY_CURRENT_USER, 'Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run', 'NexusDesktopApp');

    // Register elevated interactive NexusAgent logon task natively (no PowerShell)
    RegisterNexusAgentTask();
  end;
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var
  AgentExe: string;
  ResultCode: Integer;
  ExecOk: Boolean;
begin
  if CurUninstallStep = usUninstall then
  begin
    ShouldWipeUserData := True;
    UnpairFailed := False;

    if not UninstallSilent then
    begin
      ShouldWipeUserData := (MsgBox(
        'Do you want to unpair this PC from your Nexus account and remove all local data (pairing token & logs)?' + #13#10 + #13#10 +
        '• Click YES for a complete uninstall (unpairs device from web dashboard).' + #13#10 +
        '• Click NO to keep your pairing data so reinstalling reconnects automatically.',
        mbConfirmation, MB_YESNO or MB_DEFBUTTON1) = IDYES);
    end;

    // 1. Revoke pairing with Nexus Cloud BEFORE stopping processes or wiping DeviceToken.dat
    if ShouldWipeUserData then
    begin
      AgentExe := ExpandConstant('{app}\resources\nexus-service.exe');
      if FileExists(AgentExe) then
      begin
        ExecOk := Exec(AgentExe, '--unpair', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
        if (not ExecOk) or (ResultCode <> 0) then
          UnpairFailed := True;
      end;
    end;

    // 2. Remove scheduled tasks first so Task Scheduler cannot respawn processes during teardown
    DeleteScheduledTask('NexusAgent');
    DeleteScheduledTask('NexusDesktopApp');
    DeleteScheduledTask('NexusBackgroundService');

    // 3. Kill running processes and stop/delete kernel drivers
    KillNexusProcessesAndDrivers();

    // 4. Remove Run registry entries (both explicit key and default AppUserModelId fallback)
    RegDeleteValue(HKEY_CURRENT_USER, 'Software\Microsoft\Windows\CurrentVersion\Run', 'NexusDesktopApp');
    RegDeleteValue(HKEY_CURRENT_USER, 'Software\Microsoft\Windows\CurrentVersion\Run', 'com.nexus.desktop');

    // 5. Clean Nexus directories from User and System PATH
    CleanNexusPath();
  end
  else if CurUninstallStep = usPostUninstall then
  begin
    if ShouldWipeUserData then
      CleanUserDataProfiles();

    if UnpairFailed and (not UninstallSilent) then
    begin
      MsgBox(
        'Nexus has been uninstalled from this PC, but we could not reach the cloud server to unpair it (offline or server timeout).' + #13#10 + #13#10 +
        'Please remove this device manually from your Nexus Web Dashboard: https://nexuspcai.vercel.app',
        mbInformation, MB_OK);
    end;
  end;
end;

[Run]
; 1. Start elevated Background Agent immediately after installation so Named Pipe is ready before UI launches
Filename: "schtasks.exe"; Parameters: "/run /tn ""NexusAgent"""; Flags: runhidden waituntilterminated; StatusMsg: "Starting Background Agent..."

; 2. Launch the Nexus Desktop App on the final screen
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent runasoriginaluser

[UninstallDelete]
Type: filesandordirs; Name: "{app}"
