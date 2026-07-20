$ErrorActionPreference = "Stop"

$SrcDir = $PSScriptRoot
$DestDir = Join-Path $env:USERPROFILE ".claude\skills"

New-Item -ItemType Directory -Force -Path $DestDir | Out-Null

$count = 0
Get-ChildItem -Path $SrcDir -Directory -Filter "sultan-*" | ForEach-Object {
    $target = Join-Path $DestDir $_.Name
    Copy-Item -Path $_.FullName -Destination $target -Recurse -Force
    Write-Host "  installed: $($_.Name)"
    $count++
}

Write-Host ""
Write-Host "Sultan Skills installed ($count skills) -> $DestDir"
Write-Host "Restart Claude Code, then use e.g. /sultan-code-review"
