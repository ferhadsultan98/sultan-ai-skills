$ErrorActionPreference = 'Stop'
$installer = Join-Path $PSScriptRoot 'scripts\install.js'
& node $installer @args
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
