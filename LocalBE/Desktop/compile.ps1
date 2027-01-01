$ErrorActionPreference = "Stop"

Push-Location $PSScriptRoot
try {
    Write-Host "Building Nexus Service-Only Installer..." -ForegroundColor Cyan

    Write-Host "`n1). Compiling Nexus Companion Service..." -ForegroundColor Yellow
    & ".\build_companion.ps1"
    if ($LASTEXITCODE -ne 0) {
        throw "Companion build failed with exit code $LASTEXITCODE"
    }

    Write-Host "`n2). Compiling Inno Setup Service Installer..." -ForegroundColor Yellow
    $iscc = @(
        "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe",
        "C:\Program Files\Inno Setup 7\ISCC.exe",
        "C:\Program Files (x86)\Inno Setup 6\ISCC.exe",
        "C:\Program Files\Inno Setup 6\ISCC.exe"
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1

    if (-not $iscc) {
        throw "Inno Setup compiler (ISCC.exe) not found."
    }

    & $iscc ".\service_setup.iss"
    if ($LASTEXITCODE -ne 0) {
        throw "Inno Setup compile failed with exit code $LASTEXITCODE"
    }

    Write-Host "`nDONE! Service installer ready: production\nexus-service-setup.exe" -ForegroundColor Green
}
finally {
    Pop-Location
}
