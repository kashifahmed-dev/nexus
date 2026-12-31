write-output "Building the Agent.."
Stop-Process -Name "nexus-service", "nexus-agent", "nexus" -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 500
set-location companion
Start-Sleep 5

Write-Output "Compiling the nexus companion exe file..."
dotnet publish Nexus.Agent.csproj -c Release -r win-x64 --self-contained `
-p:PublishSingleFile=true `
-p:IncludeNativeLibrariesForSelfExtract=true `
-p:EnableCompressionInSingleFile=true `
-p:OutputType=WinExe `
-o ./dist
Write-Output "Compiling done!"
Set-Location ..
