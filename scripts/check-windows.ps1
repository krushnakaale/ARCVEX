param([string]$GameId, [int]$Port=9245,[string]$ExecutablePath)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$title = if ($GameId -eq 'snake') { 'Snake Evolution' } else {
  (Get-Content -Raw -LiteralPath 'scripts/arcade-games.json' | ConvertFrom-Json).PSObject.Properties[$GameId].Value
}
if (-not $title) { throw 'Unknown game.' }
$file = ($title -replace '[^A-Za-z0-9]+','-') + '.exe'
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--enable-unsafe-swiftshader --remote-debugging-port=' + $Port
$env:ARCVEX_SNAKE_PROFILE_DIR = Join-Path (Get-Location) ('.snake-native/check-' + $GameId + '-' + [Guid]::NewGuid().ToString('n'))
$directory = if ($GameId -eq 'snake') { 'windows' } else { $GameId }
if (!$ExecutablePath) { $ExecutablePath = '.snake-native/' + $directory + '/' + $file }
$path = (Resolve-Path -LiteralPath $ExecutablePath).Path
$game = Start-Process -FilePath $path -WindowStyle Hidden -PassThru
try {
  node scripts/check-windows.mjs $Port $GameId $title
  if ($LASTEXITCODE -ne 0) { throw 'Windows game check failed.' }
  if (-not $game.WaitForExit(5000)) { throw 'Exit did not close the executable.' }
} finally {
  if (-not $game.HasExited) { Stop-Process -Id $game.Id }
}
