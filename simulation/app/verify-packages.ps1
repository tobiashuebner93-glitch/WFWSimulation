param([Parameter(Mandatory)][string]$Output)
$ErrorActionPreference = 'Stop'
$directory = (Resolve-Path -LiteralPath $Output).Path
$version = & node --input-type=module -e "import {pathToFileURL} from 'node:url'; console.log((await import(pathToFileURL(process.argv[1]))).buildVersion)" (Join-Path $PSScriptRoot 'version.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Versionsquelle fehlt.' }
$reference = Get-Content -Raw (Join-Path $directory 'Windows/manifest.json')
foreach ($platform in 'Windows-x64','Mobil-iPhone-iPad') {
    $zip = Join-Path $directory "Gruenderkurs-$version-$platform.zip"
    $dest = Join-Path $directory ("verify-$platform-" + [guid]::NewGuid())
    Expand-Archive -LiteralPath $zip -DestinationPath $dest
    $raw = Get-Content -Raw (Join-Path $dest 'manifest.json')
    $manifest = $raw | ConvertFrom-Json
    if ($raw -ne $reference -or $manifest.version -ne $version) { throw "Falscher Build in $platform" }
    $launcher = Join-Path $dest $manifest.launcher.name
    if (-not (Test-Path -LiteralPath $launcher -PathType Leaf) -or
        (Get-FileHash -LiteralPath $launcher).Hash -ne $manifest.launcher.sha256) {
        throw "Paketlauncher fehlt oder hat falsche Prüfsumme in $platform"
    }
    foreach ($asset in $manifest.files.PSObject.Properties) {
        $path = Join-Path $dest ('web/' + $asset.Name)
        if ((Get-FileHash -LiteralPath $path).Hash -ne $asset.Value) { throw "Dateifehler in $path" }
    }
    if ($platform -eq 'Mobil-iPhone-iPad') {
        $start = Join-Path $dest '00-GRUENDERKURS-STARTEN.html'
        if (-not (Test-Path -LiteralPath $start -PathType Leaf)) { throw 'Direkte Mobil-Startdatei fehlt.' }
        $markup = Get-Content -Raw -LiteralPath $start
        if (-not $markup.Contains('id="gameModules"') -or -not $markup.Contains('gruenderkurs/build-0.14/main.mjs') -or
            $markup.Contains('<script type="module" src="./main.mjs"')) {
            throw 'Mobiler Direktstart enthält nicht den vollständigen Spielcode.'
        }
    }
    if ($platform -eq 'Windows-x64') {
        if (-not (Test-Path -LiteralPath (Join-Path $dest '00-START-HIER.txt'))) { throw 'Windows-Startanleitung fehlt.' }
        $exe = Join-Path $dest 'Gründerkurs starten.exe'
        $bytes = [IO.File]::ReadAllBytes($exe)
        $pe = [BitConverter]::ToInt32($bytes, 60)
        if ([BitConverter]::ToUInt16($bytes, $pe + 4) -ne 34404 -or [BitConverter]::ToUInt16($bytes, $pe + 92) -ne 2) {
            throw 'Windows-x64-GUI erwartet.'
        }
        $icon = [IO.File]::ReadAllBytes((Resolve-Path (Join-Path $PSScriptRoot '../desktop/src-tauri/icons/icon.ico')).Path)
        $binary = [Text.Encoding]::Latin1.GetString($bytes)
        for ($i = 0; $i -lt 6; $i++) {
            $size = [BitConverter]::ToInt32($icon, 14 + 16 * $i)
            $offset = [BitConverter]::ToInt32($icon, 18 + 16 * $i)
            if (-not $binary.Contains([Text.Encoding]::Latin1.GetString($icon, $offset, $size))) { throw 'Icon-Ebene fehlt.' }
        }
    }
    Write-Output "$platform $version $($manifest.buildSha256)"
}
