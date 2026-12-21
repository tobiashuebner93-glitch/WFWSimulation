param(
    [Parameter(Mandatory)][string]$Output,
    [Parameter(Mandatory)][string]$NodeDistribution
)

$ErrorActionPreference = 'Stop'
$directory = [IO.Path]::GetFullPath($Output, (Get-Location).Path)
$runtime = (Resolve-Path -LiteralPath $NodeDistribution).Path
$runtimeFiles = @{
    'node.exe' = '48D1892809AC34D21AED7B21B3FBF6D6A4273B34A6637215E02F2D8FCEFCB38E'
    'LICENSE' = '64BAF6633CDBE45FCB8C0CABCB9C278B325B1FF1F828B51481D4E4E2B4C8C7C6'
}
foreach ($file in $runtimeFiles.Keys) {
    if ((Get-FileHash -LiteralPath (Join-Path $runtime $file)).Hash -ne $runtimeFiles[$file]) {
        throw "Unerwartete Datei in der Node.js-Distribution: $file"
    }
}

$compiler = Join-Path $env:SystemRoot 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
if (-not (Test-Path -LiteralPath $compiler -PathType Leaf)) { throw 'Der lokale C#-Compiler fehlt.' }
if (Test-Path -LiteralPath $directory) { throw 'Bitte ein neues Ausgabeverzeichnis angeben.' }
New-Item -ItemType Directory -Path $directory | Out-Null
$windows = Join-Path $directory 'Windows'
$mobile = Join-Path $directory 'Mobil'
& (Join-Path $runtime 'node.exe') (Join-Path $PSScriptRoot 'build.mjs') $windows
if ($LASTEXITCODE -ne 0) { throw 'Der Web-Build ist fehlgeschlagen.' }
$manifest = Get-Content -Raw -LiteralPath (Join-Path $windows 'manifest.json') | ConvertFrom-Json
$name = 'Gruenderkurs-' + $manifest.version

New-Item -ItemType Directory -Path $mobile | Out-Null
Copy-Item -LiteralPath (Join-Path $windows 'web') -Destination $mobile -Recurse
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'START-MOBIL.md') -Destination (Join-Path $mobile 'START.md')
Copy-Item -LiteralPath (Join-Path $windows 'manifest.json') -Destination $mobile
Copy-Item -LiteralPath (Join-Path $windows 'serve.mjs') -Destination $mobile
& (Join-Path $runtime 'node.exe') (Join-Path $PSScriptRoot 'build-mobile-start.mjs') $mobile
if ($LASTEXITCODE -ne 0) { throw 'Der direkte Mobilstart konnte nicht erstellt werden.' }

$embedded = Join-Path $windows 'runtime'
New-Item -ItemType Directory -Path $embedded | Out-Null
foreach ($file in $runtimeFiles.Keys) {
    Copy-Item -LiteralPath (Join-Path $runtime $file) -Destination $embedded
}
'https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip' |
    Set-Content -LiteralPath (Join-Path $embedded 'QUELLE.txt')
$application = Join-Path $windows 'Gründerkurs starten.exe'
$icon = Join-Path $PSScriptRoot '../desktop/src-tauri/icons/icon.ico'
& $compiler /nologo /target:winexe /platform:x64 /codepage:65001 /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/win32icon:$icon" "/out:$application" (Join-Path $PSScriptRoot 'WindowsLauncher.cs')
if ($LASTEXITCODE -ne 0) { throw 'Der Windows-Starter konnte nicht erstellt werden.' }
Remove-Item -LiteralPath (Join-Path $windows 'Gründerkurs starten.cmd')
@'
GRÜNDERKURS STARTEN · WINDOWS

1. Das ZIP vollständig entpacken.
2. Im entpackten Ordner „Gründerkurs starten.exe“ doppelt anklicken.
3. Das Spiel öffnet sich im Standardbrowser.

Node.js muss nicht installiert werden. Den Ordner „runtime“ nicht entfernen.
Das Spiel über das Gründerkurs-Symbol rechts unten im Windows-Infobereich beenden.
'@ | Set-Content -LiteralPath (Join-Path $windows '00-START-HIER.txt') -Encoding utf8

foreach ($package in @(@{Folder = $mobile; Label = 'Mobil-iPhone-iPad'}, @{Folder = $windows; Label = 'Windows-x64'})) {
    $zip = Join-Path $directory ($name + '-' + $package.Label + '.zip')
    Compress-Archive -Path (Join-Path $package.Folder '*') -DestinationPath $zip
    $checksum = (Get-FileHash -LiteralPath $zip).Hash
    "$checksum  $(Split-Path -Leaf $zip)" | Set-Content -LiteralPath ($zip + '.sha256')
    Write-Output $zip
}
