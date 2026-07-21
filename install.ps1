$ErrorActionPreference = "Stop"

$Repo = "https://github.com/ferhadsultan98/sultan-ai-skills.git"
$DestDir = Join-Path $env:USERPROFILE ".claude\skills"
$AgentDir = Join-Path $env:USERPROFILE ".claude\agents"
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

    New-Item -ItemType Directory -Force -Path $AgentDir | Out-Null
    $agentSource = Join-Path $TmpDir "sultan-ai-skills\sultan-crew\agents"
    $agentCount = 0
    if (Test-Path $agentSource) {
        Get-ChildItem -Path $agentSource -File -Filter "sultan-crew-*.md" | ForEach-Object {
            Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $AgentDir $_.Name) -Force
            Write-Host "  installed agent: $($_.BaseName)"
            $agentCount++
        }
    }

    Write-Host ""
    Write-Host "Sultan Skills installed/updated ($count skills) -> $DestDir"
    Write-Host "Sultan Crew agents installed/updated ($agentCount agents) -> $AgentDir"
    Write-Host "Re-run this same command anytime to update to the latest version."
    Write-Host "Restart Claude Code, then use e.g. /sultan-code-review"
}
finally {
    Remove-Item -Recurse -Force $TmpDir -ErrorAction SilentlyContinue
}
