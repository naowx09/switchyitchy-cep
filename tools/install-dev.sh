#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="$(xmllint --xpath 'string(/ExtensionManifest/@ExtensionBundleVersion)' "$ROOT/CSXS/manifest.xml")"
DEV_BUNDLE="com.switchyitchy.cep.dev"
DEV_PANEL="com.switchyitchy.cep.dev.panel"
DEV_NAME="SwitchyItchy DEV"
EXT_ROOT="$HOME/Library/Application Support/Adobe/CEP/extensions"
DEST="$EXT_ROOT/$DEV_BUNDLE"
LEGACY_DEST="$EXT_ROOT/com.switchyitchy.cep"
ZXP="$ROOT/dist/SwitchyItchy-$VERSION.zxp"

if [[ ! -f "$ZXP" ]]; then
    "$ROOT/tools/build-zxp.sh"
fi

rm -rf "$DEST"
# Older install-dev versions wrote a same-id copy here, which shadows the
# released extension. Clean it up if present.
rm -rf "$LEGACY_DEST"
mkdir -p "$DEST"
unzip -q "$ZXP" -d "$DEST"

# Give the DEV copy its own bundle id and menu name so it can coexist with the
# released extension installed by the ZXP installer.
MANIFEST="$DEST/CSXS/manifest.xml"
sed -i '' \
    -e 's/ExtensionBundleId="com\.switchyitchy\.cep"/ExtensionBundleId="com.switchyitchy.cep.dev"/' \
    -e 's/ExtensionBundleName="SwitchyItchy"/ExtensionBundleName="SwitchyItchy DEV"/' \
    -e 's/Id="com\.switchyitchy\.cep\.panel"/Id="com.switchyitchy.cep.dev.panel"/g' \
    -e 's#<Menu>SwitchyItchy</Menu>#<Menu>SwitchyItchy DEV</Menu>#' \
    "$MANIFEST"

# The DEV copy is unsigned (its manifest no longer matches the ZXP signature).
rm -rf "$DEST/META-INF"

cat > "$DEST/.debug" <<'DEBUG'
<?xml version="1.0" encoding="UTF-8"?>
<ExtensionList>
  <Extension Id="com.switchyitchy.cep.dev.panel">
    <HostList>
      <Host Name="AEFT" Port="13900"/>
    </HostList>
  </Extension>
</ExtensionList>
DEBUG

defaults write com.adobe.CSXS.11 PlayerDebugMode 1 2>/dev/null || true
defaults write com.adobe.CSXS.12 PlayerDebugMode 1 2>/dev/null || true
defaults write com.adobe.CSXS.13 PlayerDebugMode 1 2>/dev/null || true

printf 'Installed development copy at:\n  %s\n' "$DEST"
printf 'Panel: %s (%s, v%s)\n' "$DEV_NAME" "$DEV_BUNDLE" "$VERSION"
printf 'Debug port: 13900 (restart the panel process to pick it up).\n'
printf 'Restart After Effects, then open Window > Extensions > %s.\n' "$DEV_NAME"
