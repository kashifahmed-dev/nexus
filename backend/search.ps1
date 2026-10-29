param(
    [string]$Path = ".",
    [string[]]$Keywords = @(),
    [string]$Content = "",
    [string[]]$Exclude = @("node_modules", "dist", "build", "bin", "obj", ".git", ".next", ".turbo", ".cache"),
    [int]$MaxDepth = 15,
    [switch]$IsFile,
    [switch]$Json
)

$results = [System.Collections.Generic.List[PSCustomObject]]::new()
$CleanKeywords = $Keywords | ForEach-Object { $_.TrimStart('.') }
$IncludePattern = if ($CleanKeywords.Count -gt 0) { ($CleanKeywords | ForEach-Object { [regex]::Escape($_) }) -join "|" } else { ".*" }
$stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
function Search-Directory($currentPath, $currentDepth) {
    if ($currentDepth -gt $MaxDepth) { return }

    try {
        $entries = Get-ChildItem -Path $currentPath -Force -ErrorAction SilentlyContinue | Where-Object {
            $_.Name -notin $Exclude -and $_.Name -notmatch '^[\.\$\#\@_~]'
        }
    } catch {
        return
    }

    foreach ($item in $entries) {
        if ($item.PSIsContainer) {
            # 1. If searching for directories
            if (-not $IsFile -and [string]::IsNullOrEmpty($Content)) {
                if ($item.Name -match $IncludePattern) {
                    $results.Add([PSCustomObject]@{
                        Type = "Directory"
                        Path = $item.FullName
                        Name = $item.Name
                    })
                    if (-not $Json) { Write-Host $item.FullName -ForegroundColor Green }
                }
            }
            # Always recurse into child directories!
            Search-Directory $item.FullName ($currentDepth + 1)
        }
        else {
            # 2. If searching for files
            $nameMatches = ($item.Name -match $IncludePattern) -or ($Keywords -contains $item.Extension)
            
            # Content search inside file
            if (-not [string]::IsNullOrEmpty($Content)) {
                if ($nameMatches -or $Keywords.Count -eq 0) {
                    try {
                        $matchLines = Select-String -Path $item.FullName -Pattern $Content -SimpleMatch -ErrorAction SilentlyContinue
                        if ($matchLines) {
                            foreach ($m in $matchLines) {
                                $results.Add([PSCustomObject]@{
                                    Type = "File"
                                    Path = $item.FullName
                                    Line = $m.LineNumber
                                    Snippet = $m.Line.Trim()
                                })
                                if (-not $Json) {
                                    Write-Host "$($item.FullName):$($m.LineNumber)" -ForegroundColor Cyan
                                    Write-Host "  -> $($m.Line.Trim())" -ForegroundColor Yellow
                                }
                            }
                        }
                    } catch {}
                }
            }
            # Pure file name search
            elseif ($IsFile -and $nameMatches) {
                $results.Add([PSCustomObject]@{
                    Type = "File"
                    Path = $item.FullName
                    Name = $item.Name
                    SizeKB = [math]::Round($item.Length / 1KB, 2)
                })
                if (-not $Json) {
                    Write-Host "$($item.FullName) ($([math]::Round($item.Length / 1KB, 1)) KB)" -ForegroundColor Green
                }
            }
        }
    }
}
# Resolve root path
$resolvedRoot = (Resolve-Path $Path).Path
Search-Directory $resolvedRoot 0

$stopwatch.Stop()
$elapsed = [math]::Round($stopwatch.Elapsed.TotalSeconds, 2)

if ($Json) {
    $results | ConvertTo-Json -Depth 3
} else {
    Write-Host ""
    Write-Host "──────────────────────────────────────────────────────" -ForegroundColor DarkGray
    if (-not [string]::IsNullOrEmpty($Content)) {
        $uniqueFiles = ($results | Select-Object -ExpandProperty Path -Unique).Count
        Write-Host "[Summary] Found $($results.Count) match(es) across $uniqueFiles file(s) in ${elapsed}s" -ForegroundColor Cyan
    } elseif ($IsFile) {
        Write-Host "[Summary] Found $($results.Count) file(s) in ${elapsed}s" -ForegroundColor Cyan
    } else {
        Write-Host "[Summary] Found $($results.Count) folder(s) in ${elapsed}s" -ForegroundColor Cyan
    }
}