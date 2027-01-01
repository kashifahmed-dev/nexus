#define MyAppName "Nexus Service"
#define MyAppVersion "4.3.2"
#define MyAppPublisher "Nexus Team"
#define MyAppURL "https://nexuspcai.vercel.app"

[Setup]
AppId={{9C5E3B81-2244-4F1A-93B2-8F546E829B01}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}

; Default install folder is the Electron app's resources directory.
; The updater can override this via /DIR="<resourcesPath>" for custom installs.
DefaultDirName={autopf}\Nexus\resources
DisableDirPage=yes
DisableProgramGroupPage=yes
DisableWelcomePage=yes
DisableFinishedPage=yes

PrivilegesRequired=admin
MinVersion=10.0.17763
UsedUserAreasWarning=no
ArchitecturesInstallIn64BitMode=x64compatible

; Prevent a duplicate entry in Windows Installed Apps / Control Panel.
Uninstallable=no
CreateUninstallRegKey=no

OutputDir=production
OutputBaseFilename=nexus-service-setup
SetupIconFile=nexus\assets\nexus.ico
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern

[Files]
Source: "companion\dist\nexus.exe"; DestDir: "{app}"; DestName: "nexus-service.exe"; Flags: ignoreversion

[Code]
function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  ResultCode: Integer;
begin
  // Stop both current and legacy agent executable names before replacing.
  Exec('taskkill.exe', '/F /IM nexus-service.exe /T', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('taskkill.exe', '/F /IM nexus-agent.exe /T', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Sleep(400);
  Result := '';
end;
