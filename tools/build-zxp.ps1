# SwitchyItchy 3.4.17 - Windows build
# Usage:  .\tools\build-zxp.ps1
# Requires: tools\win64\ZXPSignCmd.exe, certificate\SwitchyItchy.p12,
#           certificate\p12-password.txt (or $env:SI_P12_PASSWORD).
# Optional: Node.js for JavaScript syntax checks.

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Signer = Join-Path $Root "tools\win64\ZXPSignCmd.exe"
$Cert = Join-Path $Root "certificate\SwitchyItchy.p12"
$PassFile = Join-Path $Root "certificate\p12-password.txt"
$Dist = Join-Path $Root "dist"
$Stage = Join-Path $Dist "staging\SwitchyItchy"
$Manifest = Join-Path $Root "CSXS\manifest.xml"

function Fail([string]$Message) {
    Write-Host ""
    Write-Host "ERROR: $Message" -ForegroundColor Red
    exit 1
}

if (-not (Test-Path $Signer)) { Fail "ZXPSignCmd.exe is missing: $Signer" }
if (-not (Test-Path $Cert)) { Fail "Certificate is missing: $Cert" }
if (-not (Test-Path $Manifest)) { Fail "Manifest is missing: $Manifest" }

[xml]$xml = Get-Content $Manifest -Raw
$Version = [string]$xml.ExtensionManifest.ExtensionBundleVersion
$Bundle = [string]$xml.ExtensionManifest.ExtensionBundleId
if (-not $Version) { Fail "Could not read ExtensionBundleVersion." }
if ($Bundle -ne "com.switchyitchy.cep") { Fail "Unexpected bundle id: $Bundle" }

$Password = $env:SI_P12_PASSWORD
if (-not $Password -and (Test-Path $PassFile)) {
    $Password = (Get-Content $PassFile -Raw).Trim()
}
if (-not $Password) { Fail "No certificate password (set SI_P12_PASSWORD or certificate\p12-password.txt)." }

Write-Host ""
Write-Host "=== SwitchyItchy $Version build ==="

Write-Host ""
Write-Host "=== Syntax checks ==="
$node = Get-Command node -ErrorAction SilentlyContinue
if ($node) {
    node --check (Join-Path $Root "index.js")
    if ($LASTEXITCODE -ne 0) { Fail "index.js has a syntax error." }
    node --check (Join-Path $Root "preview.js")
    if ($LASTEXITCODE -ne 0) { Fail "preview.js has a syntax error." }
    $hostCheck = Join-Path $env:TEMP "si_host_check.js"
    Copy-Item (Join-Path $Root "jsx\host.jsx") $hostCheck -Force
    node --check $hostCheck
    $code = $LASTEXITCODE
    Remove-Item $hostCheck -Force -ErrorAction SilentlyContinue
    if ($code -ne 0) { Fail "jsx/host.jsx has a syntax error." }
} else {
    Write-Warning "Node.js not found - skipping JavaScript syntax checks."
}

$hostSource = Get-Content (Join-Path $Root "jsx\host.jsx") -Raw
if ($hostSource -notmatch ('var VERSION = "' + [regex]::Escape($Version) + '";')) {
    Fail "jsx/host.jsx VERSION does not match the manifest."
}
if ($hostSource -notmatch 'var COMPAT = "2\.9\.1";') {
    Fail "jsx/host.jsx compatibility marker is missing."
}

Write-Host ""
Write-Host "=== Stage ==="
if (Test-Path $Stage) { Remove-Item $Stage -Recurse -Force }
New-Item -ItemType Directory -Path (Join-Path $Stage "CSXS") -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $Stage "jsx") -Force | Out-Null

# Production panel must not load the development mock harness.
$panelHtml = Get-Content (Join-Path $Root "index.html")
$panelHtml = $panelHtml | Where-Object { $_ -notmatch 'preview\.js' }
$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllLines((Join-Path $Stage "index.html"), $panelHtml, $utf8)

Copy-Item (Join-Path $Root "index.js") (Join-Path $Stage "index.js") -Force
Copy-Item (Join-Path $Root "styles.css") (Join-Path $Stage "styles.css") -Force
Copy-Item $Manifest (Join-Path $Stage "CSXS\manifest.xml") -Force
Copy-Item (Join-Path $Root "jsx\CSInterface.js") (Join-Path $Stage "jsx\CSInterface.js") -Force
Copy-Item (Join-Path $Root "jsx\host.jsx") (Join-Path $Stage "jsx\host.jsx") -Force
$assets = Join-Path $Root "assets"
if (Test-Path $assets) { Copy-Item $assets (Join-Path $Stage "assets") -Recurse -Force }

if (Select-String -Path (Join-Path $Stage "index.html") -Pattern 'preview\.js' -Quiet) {
    Fail "Development harness leaked into the staged build."
}

Write-Host ""
Write-Host "=== Sign ==="
$Zxp = Join-Path $Dist "SwitchyItchy-$Version.zxp"
if (Test-Path $Zxp) { Remove-Item $Zxp -Force }
& $Signer -sign $Stage $Zxp $Cert $Password
if ($LASTEXITCODE -ne 0) { Fail "Signing failed." }

Write-Host ""
Write-Host "=== Verify ==="
$verifyOutput = & $Signer -verify $Zxp -certInfo -skipOnlineRevocationChecks 2>&1
$verifyCode = $LASTEXITCODE
$verifyOutput | Tee-Object -FilePath (Join-Path $Dist "verify-$Version.txt")
if ($verifyCode -ne 0) { Fail "Signature verification failed." }

Write-Host ""
Write-Host "=== Checksum ==="
$hash = (Get-FileHash $Zxp -Algorithm SHA256).Hash.ToLower()
"$hash  SwitchyItchy-$Version.zxp" | Set-Content (Join-Path $Dist "SwitchyItchy-$Version.sha256") -Encoding ASCII
Write-Host "$hash"

Write-Host ""
Write-Host "Built: $Zxp"
Write-Host "Staged files:"
Get-ChildItem $Stage -Recurse -File | ForEach-Object { $_.FullName.Substring($Stage.Length + 1) } | Sort-Object
