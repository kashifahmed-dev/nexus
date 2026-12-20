# Close any running Nexus / Electron processes so files aren't locked
Stop-Process -Name "nexus", "electron" -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 500

Set-Location ./nexus
Write-Host "Creating the electron app setup file" -ForegroundColor Cyan
Remove-Item -Path "./build_output" -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path "./.vite" -Recurse -Force -ErrorAction SilentlyContinue
npm run package

Set-Location ..
