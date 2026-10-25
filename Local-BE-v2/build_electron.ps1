# Close any running Nexus / Electron processes so files aren't locked
Stop-Process -Name "nexus", "electron" -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 500

Set-Location ./nexus
Write-Host "Creating the electron app setup file" -ForegroundColor Cyan
npm run package
Set-Location ..
