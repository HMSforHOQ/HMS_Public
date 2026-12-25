# Runs DsTest (data structures) and AppTest (end to end).
# WARNING: the test drops and rebuilds every HMS table. Use a throw-away LOCAL database only:
#   $env:DATABASE_URL = 'mysql://root:YOUR_PASSWORD@localhost:3306/hms_test'
#   .\test.ps1
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
if (-not $env:DATABASE_URL) { Write-Host 'Set DATABASE_URL to a local test database first.'; exit 1 }
if ($env:DATABASE_URL -match 'rlwy|railway') { Write-Host 'Refusing to run the test against Railway.'; exit 1 }

& (Join-Path $root 'build.ps1')
$out = Join-Path $root 'out'
$cp = $out + ';' + (Join-Path $root 'app\lib') + '\*'
& javac -encoding UTF-8 -cp $cp -d (Join-Path $out 'test') (Join-Path $root 'app\test\DsTest.java') (Join-Path $root 'app\test\AppTest.java')
if ($LASTEXITCODE -ne 0) { throw 'Test compilation failed.' }

& java -cp ((Join-Path $out 'test') + ';' + $cp) DsTest          # data structures, no database needed
$dsCode = $LASTEXITCODE
$env:HMS_TEST_ALLOW_RESET = 'yes'
$oldKey = $env:HMS_SECRET_KEY
$env:HMS_SECRET_KEY = 'only-for-the-test-database-0123456789'
& java '-Djava.awt.headless=true' -cp ((Join-Path $out 'test') + ';' + $cp) AppTest
$code = $LASTEXITCODE
Remove-Item Env:\HMS_TEST_ALLOW_RESET
$env:HMS_SECRET_KEY = $oldKey                                   # $null removes it
exit ($code -bor $dsCode)
