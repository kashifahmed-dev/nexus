$png = [System.IO.File]::ReadAllBytes("$PSScriptRoot\nexus-main-icon.png")
$stream = [System.IO.File]::OpenWrite("$PSScriptRoot\nexus.ico")
$bw = New-Object System.IO.BinaryWriter($stream)
$bw.Write([UInt16]0); $bw.Write([UInt16]1); $bw.Write([UInt16]1)
$bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0)
$bw.Write([UInt16]1); $bw.Write([UInt16]32); $bw.Write([UInt32]$png.Length); $bw.Write([UInt32]22)
$bw.Write($png)
$bw.Close(); $stream.Close()
Write-Host "✅ nexus.ico generated successfully!" -ForegroundColor Green
