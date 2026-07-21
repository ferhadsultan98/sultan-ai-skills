$ErrorActionPreference = "Stop"

$Repo = "https://github.com/ferhadsultan98/sultan-ai-skills.git"
$DestDir = Join-Path $env:USERPROFILE ".claude\skills"
$TmpDir = Join-Path ([System.IO.Path]::GetTempPath()) ([System.Guid]::NewGuid().ToString())

New-Item -ItemType Directory -Force -Path $TmpDir | Out-Null
try {
    git clone --depth 1 $Repo (Join-Path $TmpDir "sultan-ai-skills") *> $null

    New-Item -ItemType Directory -Force -Path $DestDir | Out-Null

    $count = 0
    Get-ChildItem -Path (Join-Path $TmpDir "sultan-ai-skills") -Directory -Filter "sultan-*" | ForEach-Object {
        $target = Join-Path $DestDir $_.Name
        if (Test-Path $target) { Remove-Item -Recurse -Force $target }
        Copy-Item -Path $_.FullName -Destination $target -Recurse -Force
        Write-Host "  installed: $($_.Name)"
        $count++
    }

    Write-Host ""
    Write-Host "Sultan Skills installed/updated ($count skills) -> $DestDir"
    Write-Host "Re-run this same command anytime to update to the latest version."
    Write-Host "Restart Claude Code, then use e.g. /sultan-code-review"
}
finally {
    Remove-Item -Recurse -Force $TmpDir -ErrorAction SilentlyContinue
}
