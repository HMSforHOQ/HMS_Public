# Starts HMS. Set DATABASE_URL first, for example:
#   $env:DATABASE_URL = 'mysql://root:YOUR_PASSWORD@localhost:3306/hms'
# Usage:  .\run.ps1            start the application
#         .\run.ps1 -Setup     create missing tables, routines and sample data, then exit
#         .\run.ps1 -Reset     DROP all HMS tables and rebuild them with sample data (asks first)
param([switch]$Setup, [switch]$Reset)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

if (-not $env:DATABASE_URL) {
    Write-Host 'DATABASE_URL is not set. Example:'
    Write-Host "  `$env:DATABASE_URL = 'mysql://root:YOUR_PASSWORD@localhost:3306/hms'"
    exit 1
}
if (-not (Test-Path (Join-Path $root 'out\hms\ui\MainFrame.class'))) {
    & (Join-Path $root 'build.ps1')
}
$cp = (Join-Path $root 'out') + ';' + (Join-Path $root 'app\lib') + '\*'

if ($Reset) {
    $answer = Read-Host 'This deletes ALL HMS data in the database. Type RESET to continue'
    if ($answer -ne 'RESET') { exit 1 }
    & java -cp $cp hms.db.InitDatabase --reset
} elseif ($Setup) {
    & java -cp $cp hms.db.InitDatabase
} else {
    & java -cp $cp hms.ui.MainFrame
}
