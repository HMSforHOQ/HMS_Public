# Compiles HMS into .\out and copies the SQL scripts and the logo next to the classes.
# Usage:  .\build.ps1
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$src = Join-Path $root 'app\src'
$out = Join-Path $root 'out'

if (Test-Path $out) { Remove-Item -Recurse -Force $out }
New-Item -ItemType Directory -Force $out | Out-Null

# Relative paths keep the javac arguments plain ASCII even though the project folder name is Arabic.
Push-Location $src
try {
    $sources = Get-ChildItem -Path 'hms' -Recurse -Filter *.java |
        ForEach-Object { Resolve-Path -Relative $_.FullName }
    $cp = (Join-Path $root 'app\lib') + '\*'
    & javac -encoding UTF-8 -Xlint:all,-serial,-this-escape -cp $cp -d $out $sources
    if ($LASTEXITCODE -ne 0) { throw 'Compilation failed.' }
} finally {
    Pop-Location
}

foreach ($dir in 'hms\db\sql', 'hms\ui\assets') {
    $target = Join-Path $out $dir
    New-Item -ItemType Directory -Force $target | Out-Null
    Copy-Item (Join-Path $src "$dir\*") $target
}
Write-Host "Build OK -> $out"
