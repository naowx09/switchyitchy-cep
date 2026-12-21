# SwitchyItchy 3.4.16 - Windows development install
# Usage:  .\tools\install-dev.ps1
# Copies the built ZXP into the CEP extensions folder as a separate DEV
# extension (bundle com.switchyitchy.cep.dev), enables PlayerDebugMode
# and writes a .debug file for Chrome DevTools on 127.0.0.1:13900.
# The released panel keeps its own bundle id, so both can coexist.

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Manifest = Join-Path $Root "CSXS\manifest.xml"
$DevBundle = "com.switchyitchy.cep.dev"
$DevPanel = "com.switchyitchy.cep.dev.panel"
$DevName = "SwitchyItchy DEV"

if (-not (Test-Path $Manifest)) { Write-Host "Manifest not found." -ForegroundColor Red; exit 1 }
[xml]$xml = Get-Content $Manifest -Raw
$Version = [string]$xml.ExtensionManifest.ExtensionBundleVersion
$Zxp = Join-Path $Root "dist\SwitchyItchy-$Version.zxp"

if (-not (Test-Path $Zxp)) {
    Write-Host "Package not found - building first..."
    & (Join-Path $Root "tools\build-zxp.ps1")
    if ($LASTEXITCODE -ne 0) { exit 1 }
}

$ExtRoot = Join-Path $env:APPDATA "Adobe\CEP\extensions"
$Dest = Join-Path $ExtRoot $DevBundle
$LegacyDest = Join-Path $ExtRoot "com.switchyitchy.cep"
if (Test-Path $Dest) { Remove-Item $Dest -Recurse -Force }
# Older install-dev versions wrote a same-id copy here, which shadows the
# released extension. Clean it up if present.
if (Test-Path $LegacyDest) { Remove-Item $LegacyDest -Recurse -Force }
New-Item -ItemType Directory -Path $Dest -Force | Out-Null

# Expand-Archive rejects the .zxp extension; copy to a .zip first.
$TempZip = Join-Path $env:TEMP "SwitchyItchy-dev.zip"
Copy-Item $Zxp $TempZip -Force
Expand-Archive -Path $TempZip -DestinationPath $Dest -Force
Remove-Item $TempZip -Force

# Give the DEV copy its own bundle id and menu name so it can coexist with the
# released extension installed by the ZXP installer.
$DevManifest = Join-Path $Dest "CSXS\manifest.xml"
$raw = Get-Content $DevManifest -Raw
$raw = $raw.Replace('ExtensionBundleId="com.switchyitchy.cep"', 'ExtensionBundleId="' + $DevBundle + '"')
$raw = $raw.Replace('ExtensionBundleName="SwitchyItchy"', 'ExtensionBundleName="' + $DevName + '"')
$raw = $raw.Replace('Id="com.switchyitchy.cep.panel"', 'Id="' + $DevPanel + '"')
$raw = $raw.Replace('<Menu>SwitchyItchy</Menu>', '<Menu>' + $DevName + '</Menu>')
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($DevManifest, $raw, $utf8NoBom)

# The DEV copy is unsigned (its manifest no longer matches the ZXP signature).
$DevMeta = Join-Path $Dest "META-INF"
if (Test-Path $DevMeta) { Remove-Item $DevMeta -Recurse -Force }

$debug = @"
<?xml version="1.0" encoding="UTF-8"?>
<ExtensionList>
  <Extension Id="$DevPanel">
    <HostList>
      <Host Name="AEFT" Port="13900"/>
    </HostList>
  </Extension>
</ExtensionList>
"@
Set-Content -Path (Join-Path $Dest ".debug") -Value $debug -Encoding UTF8

foreach ($v in 11, 12, 13) {
    $key = "HKCU:\Software\Adobe\CSXS.$v"
    New-Item -Path $key -Force | Out-Null
    New-ItemProperty -Path $key -Name PlayerDebugMode -Value "1" -PropertyType String -Force | Out-Null
}

Write-Host ""
Write-Host "Installed development copy:"
Write-Host "  $Dest"
Write-Host "Panel: $DevName (bundle $DevBundle, v$Version)"
Write-Host "Debug port: 127.0.0.1:13900"
Write-Host "Restart After Effects, then open Window > Extensions > $DevName."
