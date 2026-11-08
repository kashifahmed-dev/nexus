write-host "Starting buliding the nexus setup exe file...."

write-host "1). Compiling Nexus Companion..." -ForegroundColor Yellow
& ".\build_companion.ps1"

Write-Host "`n2). Packaging Electron App..." -ForegroundColor Yellow
& ".\build_electron.ps1"

Write-Host "`n3). Compiling Inno Setup Installer (with loading bar)..." -ForegroundColor Yellow

$iscc = "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe"
if (-not (Test-Path $iscc)) {
    $iscc = "C:\Program Files\Inno Setup 7\ISCC.exe"
}
if (-not (Test-Path $iscc)) {
    $iscc = "C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
}
if (-not (Test-Path $iscc)) {
    $iscc = "C:\Program Files\Inno Setup 6\ISCC.exe"
}
& $iscc ".\installer.iss"

Write-Host "🚀 DONE! Production installer ready:" -ForegroundColor Green