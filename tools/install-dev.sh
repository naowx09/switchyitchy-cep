#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="$(xmllint --xpath 'string(/ExtensionManifest/@ExtensionBundleVersion)' "$ROOT/CSXS/manifest.xml")"
DEST="$HOME/Library/Application Support/Adobe/CEP/extensions/com.switchyitchy.cep"
ZXP="$ROOT/dist/SwitchyItchy-$VERSION.zxp"

if [[ ! -f "$ZXP" ]]; then
    "$ROOT/tools/build-zxp.sh"
fi

rm -rf "$DEST"
mkdir -p "$DEST"
unzip -q "$ZXP" -d "$DEST"

cat > "$DEST/.debug" <<'DEBUG'
<?xml version="1.0" encoding="UTF-8"?>
<ExtensionList>
  <Extension Id="com.switchyitchy.cep.panel">
    <HostList>
      <Host Name="AEFT" Port="13900"/>
    </HostList>
  </Extension>
</ExtensionList>
DEBUG

defaults write com.adobe.CSXS.11 PlayerDebugMode 1 2>/dev/null || true
defaults write com.adobe.CSXS.12 PlayerDebugMode 1 2>/dev/null || true

printf 'Installed unsigned development copy at:\n  %s\n' "$DEST"
printf 'Debug port: 127.0.0.1:13900 (restart the panel process to pick it up).\n'
printf 'Restart After Effects, then open Window > Extensions > SwitchyItchy.\n'
