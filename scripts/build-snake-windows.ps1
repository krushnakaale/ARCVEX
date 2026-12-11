param(
  [ValidatePattern('^[a-z][a-z0-9-]*$')][string]$GameId = 'snake',
  [switch]$SkipWebBuild,
  [string]$OutputDirectory,
  [string]$WebViewSdk = '.snake-native/webview2',
  [string]$VsDevCmd = "${env:ProgramFiles(x86)}/Microsoft Visual Studio/18/BuildTools/Common7/Tools/VsDevCmd.bat"
)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$repo = (Get-Location).Path
$sdk = (Resolve-Path -LiteralPath $WebViewSdk).Path
$devCmd = (Resolve-Path -LiteralPath $VsDevCmd).Path
$include = Join-Path $sdk 'build/native/include'
$loader = Join-Path $sdk 'build/native/x64/WebView2LoaderStatic.lib'
if (-not (Test-Path -LiteralPath $loader -PathType Leaf)) { throw 'WebView2 x64 static loader is missing.' }
if ($GameId -eq 'snake') {
  if (-not $SkipWebBuild) { node scripts/build-snake-standalone.mjs; if ($LASTEXITCODE -ne 0) { throw 'The standalone web build failed.' } }
  $output = 'dist-snake'
  $title = 'Snake Evolution'
  $build = Join-Path $repo '.snake-native/windows'
  $license = 'dist-snake/PHASER-LICENSE.md'
} else {
  $catalog = Get-Content -Raw -LiteralPath 'scripts/arcade-games.json' | ConvertFrom-Json
  $title = $catalog.PSObject.Properties[$GameId].Value
  if (-not $title) { throw 'Unknown game ID.' }
  if (-not $SkipWebBuild) { node scripts/build-arcade.mjs --standalone; if ($LASTEXITCODE -ne 0) { throw 'The standalone web build failed.' } }
  $output = 'dist-games/' + $GameId
  $build = Join-Path $repo ('.snake-native/' + $GameId)
  $license = 'LICENSE'
}
$release = 'src/games/' + $GameId + '/game.json'
$version = if (Test-Path -LiteralPath $release) { (Get-Content -Raw -LiteralPath $release | ConvertFrom-Json).version } else { '1.0.0' }
if ($OutputDirectory) { $build = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputDirectory) }
$file = ($title -replace '[^A-Za-z0-9]+','-') + '.exe'
New-Item -Path $build -ItemType Directory -Force | Out-Null
$html = [IO.File]::ReadAllText((Join-Path $repo ($output + '/index.html')))
$asset = [regex]::Match($html,'src="\./((?:assets/)?[A-Za-z0-9._-]+\.js)"')
if (-not $asset.Success) { throw 'The standalone JavaScript entry was not found.' }
$html = $html.Replace($asset.Groups[0].Value,'src="./game.js"')
[IO.File]::WriteAllText((Join-Path $build 'index.html'),$html,[Text.UTF8Encoding]::new($false))
Copy-Item -LiteralPath (Join-Path $repo ($output + '/' + $asset.Groups[1].Value)) -Destination (Join-Path $build 'game.js')
Copy-Item -LiteralPath (Join-Path $repo $license) -Destination (Join-Path $build 'phaser-license.txt')
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Expected a three-part executable version.' }
$resourceVersion = ($version -replace '\.', ',') + ',0'
$resources = (Get-Content -Raw -LiteralPath 'standalone/snake/windows/game.rc').Replace('Snake Evolution',$title).Replace('Snake-Evolution.exe',$file).Replace('1,0,0,0',$resourceVersion).Replace('1.0.0',$version)
[IO.File]::WriteAllText((Join-Path $build 'game.rc'),$resources)
$source = Join-Path $repo 'standalone/snake/windows/host.cpp'
Push-Location -LiteralPath $build
try {
  $command = 'call "' + $devCmd + '" -arch=x64 -host_arch=x64 && rc /nologo game.rc && cl /nologo /std:c++17 /EHsc /O2 /MT /DUNICODE /D_UNICODE /I"' + $include + '" "' + $source + '" game.res "' + $loader + '" /Fe:' + $file + ' /link /SUBSYSTEM:WINDOWS ole32.lib user32.lib gdi32.lib shell32.lib shlwapi.lib version.lib advapi32.lib'
  cmd.exe /d /c $command
  if ($LASTEXITCODE -ne 0) { throw 'The Windows executable build failed.' }
  Get-Item -LiteralPath $file | Select-Object FullName,Length
  Get-FileHash -LiteralPath $file -Algorithm SHA256
} finally { Pop-Location }
