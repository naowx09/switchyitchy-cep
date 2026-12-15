#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SIGNER="$ROOT/tools/ZXPSignCmd"
CERT="$ROOT/certificate/SwitchyItchy.p12"
PASSFILE="$ROOT/certificate/p12-password.txt"
DIST="$ROOT/dist"
STAGE="$DIST/staging/SwitchyItchy"
MANIFEST="$ROOT/CSXS/manifest.xml"

fail(){ printf '\nERROR: %s\n' "$1" >&2; exit 1; }
need(){ [[ -e "$1" ]] || fail "Missing required path: $1"; }

[[ -x "$SIGNER" ]] || fail "ZXPSignCmd is missing or not executable: $SIGNER"
need "$CERT"
need "$MANIFEST"
command -v node >/dev/null || fail "node is required for syntax checks."
command -v xmllint >/dev/null || fail "xmllint is required for manifest validation."

VERSION="$(xmllint --xpath 'string(/ExtensionManifest/@ExtensionBundleVersion)' "$MANIFEST")"
BUNDLE="$(xmllint --xpath 'string(/ExtensionManifest/@ExtensionBundleId)' "$MANIFEST")"
[[ "$BUNDLE" == "com.switchyitchy.cep" ]] || fail "Unexpected bundle id: $BUNDLE"
[[ -n "$VERSION" ]] || fail "Could not read the bundle version from the manifest."

PASSWORD="${SI_P12_PASSWORD:-}"
if [[ -z "$PASSWORD" && -f "$PASSFILE" ]]; then PASSWORD="$(cat "$PASSFILE")"; fi
[[ -n "$PASSWORD" ]] || fail "No certificate password (set SI_P12_PASSWORD or certificate/p12-password.txt)."

printf '\n=== SwitchyItchy %s build ===\n' "$VERSION"

printf '\n=== Syntax checks ===\n'
node --check "$ROOT/index.js"
node --check "$ROOT/preview.js"
TMP_HOST="$(mktemp -t si_host_check).js"
cp "$ROOT/jsx/host.jsx" "$TMP_HOST"
node --check "$TMP_HOST"
rm -f "$TMP_HOST"
xmllint --noout "$MANIFEST"

grep -q "var VERSION = \"$VERSION\";" "$ROOT/jsx/host.jsx" || fail "host.jsx VERSION does not match the manifest."
grep -q "var COMPAT = \"2.9.1\";" "$ROOT/jsx/host.jsx" || fail "host.jsx compatibility marker is missing."

printf '\n=== Stage ===\n'
rm -rf "$DIST/staging"
mkdir -p "$STAGE/CSXS" "$STAGE/jsx"
# Production panel must not load the development mock harness.
sed '/preview\.js/d' "$ROOT/index.html" > "$STAGE/index.html"
cp "$ROOT/index.js" "$STAGE/index.js"
cp "$ROOT/styles.css" "$STAGE/styles.css"
cp "$MANIFEST" "$STAGE/CSXS/manifest.xml"
cp "$ROOT/jsx/CSInterface.js" "$STAGE/jsx/CSInterface.js"
cp "$ROOT/jsx/host.jsx" "$STAGE/jsx/host.jsx"
if [[ -d "$ROOT/assets" ]] && [[ -n "$(find "$ROOT/assets" -type f -print -quit)" ]]; then
    cp -R "$ROOT/assets" "$STAGE/assets"
fi
find "$STAGE" -name '.DS_Store' -delete
find "$STAGE" -name '__MACOSX' -type d -prune -exec rm -rf {} + 2>/dev/null || true
if grep -R -n "preview\.js" "$STAGE"; then fail "Development harness leaked into the staged build."; fi

printf '\n=== Sign ===\n'
ZXP="$DIST/SwitchyItchy-$VERSION.zxp"
rm -f "$ZXP"
"$SIGNER" -sign "$STAGE" "$ZXP" "$CERT" "$PASSWORD"

printf '\n=== Verify ===\n'
"$SIGNER" -verify "$ZXP" -certInfo -skipOnlineRevocationChecks | tee "$DIST/verify-$VERSION.txt"

printf '\n=== Checksum ===\n'
(cd "$DIST" && shasum -a 256 "$(basename "$ZXP")" > "$(basename "SwitchyItchy-$VERSION.sha256")")
cat "$DIST/SwitchyItchy-$VERSION.sha256"

printf '\nBuilt: %s\n' "$ZXP"
printf 'Staged files:\n'
find "$STAGE" -type f | sed "s|$STAGE/||" | sort
