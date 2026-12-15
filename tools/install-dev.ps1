# SwitchyItchy 3.4.10 - Windows development install
# Usage:  .\tools\install-dev.ps1
# Copies the built ZXP into the CEP extensions folder, enables PlayerDebugMode
# and writes a .debug file for Chrome DevTools on 127.0.0.1:13900.

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Manifest = Join-Path $Root "CSXS\manifest.xml"

if (-not (Test-Path $Manifest)) { Write-Host "Manifest not found." -ForegroundColor Red; exit 1 }
[xml]$xml = Get-Content $Manifest -Raw
$Version = [string]$xml.ExtensionManifest.ExtensionBundleVersion
$Zxp = Join-Path $Root "dist\SwitchyItchy-$Version.zxp"

if (-not (Test-Path $Zxp)) {
    Write-Host "Package not found - building first..."
    & (Join-Path $Root "tools\build-zxp.ps1")
    if ($LASTEXITCODE -ne 0) { exit 1 }
}

$Dest = Join-Path $env:APPDATA "Adobe\CEP\extensions\com.switchyitchy.cep"
if (Test-Path $Dest) { Remove-Item $Dest -Recurse -Force }
New-Item -ItemType Directory -Path $Dest -Force | Out-Null

# Expand-Archive rejects the .zxp extension; copy to a .zip first.
$TempZip = Join-Path $env:TEMP "SwitchyItchy-dev.zip"
Copy-Item $Zxp $TempZip -Force
Expand-Archive -Path $TempZip -DestinationPath $Dest -Force
Remove-Item $TempZip -Force

$debug = @'
<?xml version="1.0" encoding="UTF-8"?>
<ExtensionList>
  <Extension Id="com.switchyitchy.cep.panel">
    <HostList>
      <Host Name="AEFT" Port="13900"/>
    </HostList>
  </Extension>
</ExtensionList>
'@
Set-Content -Path (Join-Path $Dest ".debug") -Value $debug -Encoding UTF8

foreach ($v in 11, 12, 13) {
    $key = "HKCU:\Software\Adobe\CSXS.$v"
    New-Item -Path $key -Force | Out-Null
    New-ItemProperty -Path $key -Name PlayerDebugMode -Value "1" -PropertyType String -Force | Out-Null
}

Write-Host ""
Write-Host "Installed development copy:"
Write-Host "  $Dest"
Write-Host "Debug port: 127.0.0.1:13900"
Write-Host "Restart After Effects, then open Window > Extensions > SwitchyItchy."
