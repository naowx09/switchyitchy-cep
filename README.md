# SwitchyItchy 3.1.1 (CEP)

SwitchyItchy is a character-rig control panel for Adobe After Effects. Version 3.1.1
continues the CEP (Common Extensibility Platform) rewrite of the ScriptUI panel
`SwitchyItchy 2.9.1.jsx`, with the same Switch, Color, controller, registry,
expression and Essential Graphics contracts.

- **Host:** After Effects 2020 or newer (AEFT 17.0+, CEP 11)
- **Bundle:** `com.switchyitchy.cep`
- **Built package:** `dist/SwitchyItchy-3.1.1.zxp`
- **Compatibility marker:** metadata and expressions remain compatible with 2.9.1

## What's new in 3.1.1

- One unified thumbnail-first Switch view. Each card has a fixed action row with
  30px buttons; it flips to show its linked artwork list (select, drag to another
  card, unlink, add selected layers, select artwork, remove item). The back
  button sits where the details button was; delete is top-right on the back.
- Plain click does nothing. **Ctrl+click** (Windows) or **Cmd+click** (macOS)
  keys at the playhead. The keyframe toggle enables Live key mode, where a plain
  click keys; its icon turns yellow while active.
- Thumbnails are cached by item artwork, so reordering or renaming keeps them
  attached without re-rendering. Only tiles whose artwork changed need a render.
- Artwork drag shows drop targets, a "Drop here" overlay, and an "Already in this
  item" state; Esc cancels the drag. The overlay stays upright on flipped cards.
- Thumbnails are written to a fresh filename per render generation, and
  switches with existing keyframes render every state correctly.
- The toolbar item count and dashed empty-state boxes are removed; empty states
  use a borderless layout, and preview rendering lives in the board footer.

## Install

1. Quit After Effects.
2. Install the signed package by double-clicking `dist/SwitchyItchy-3.1.1.zxp`, or:

   ```sh
   "/Library/Application Support/Adobe/Adobe Desktop Common/RemoteComponents/UPI/UnifiedPluginInstallerAgent/UnifiedPluginInstallerAgent.app/Contents/MacOS/UnifiedPluginInstallerAgent" --install "dist/SwitchyItchy-3.1.1.zxp"
   ```

3. In After Effects, open **Window → Extensions → SwitchyItchy**.

The package is signed with a local self-signed certificate (`CN=SwitchyItchy`), not an
Adobe-trusted certificate. If After Effects refuses to load it, enable CEP debug mode
for the installed CSXS version and restart After Effects:

```sh
defaults write com.adobe.CSXS.11 PlayerDebugMode 1
defaults write com.adobe.CSXS.12 PlayerDebugMode 1
```

## Development preview

Open `preview-frame.html` in a browser. It embeds the panel at its real 460 × 720
size against `preview.js`, an in-memory mock of the ExtendScript host. The mock is
never included in the packaged build (the build strips its script tag and verifies
it is absent).

## Build

```sh
./tools/build-zxp.sh
```

The script performs syntax checks, manifest validation, host/manifest version
matching, staging, signing and signature verification. Output:

- `dist/SwitchyItchy-3.1.1.zxp`
- `dist/SwitchyItchy-3.1.1.sha256`
- `dist/verify-3.1.1.txt`
- `dist/staging/SwitchyItchy/` (unsigned staged files)

Certificate password is read from `certificate/p12-password.txt`, or from the
`SI_P12_PASSWORD` environment variable.

## Runtime self-test (After Effects)

`tools/selftest.jsx` exercises the ExtendScript host inside a running After
Effects. It is development-only and never packaged.

1. Open any project (the test creates and deletes its own compositions).
2. **File → Scripts → Run Script File…** and choose `tools/selftest.jsx`.
3. Read the log next to the script: `tools/selftest.log`.

The suite covers controller creation/adoption, dropdown and slider Switches,
value changes, rename, item insert/reorder/remove, expression remapping,
Color creation/combine/removal, Essential Graphics publishing, name escaping,
type conversion, empty Switches and protected foreign expressions.

## Live panel check

```sh
./tools/install-dev.sh
```

This unzips the built package into
`~/Library/Application Support/Adobe/CEP/extensions/com.switchyitchy.cep`,
enables CEP `PlayerDebugMode`, writes a `.debug` file that opens Chrome DevTools
on `127.0.0.1:13900`, and prints the path. Restart After Effects, then open
**Window → Extensions → SwitchyItchy**.

To remove the development copy:

```sh
rm -rf "$HOME/Library/Application Support/Adobe/CEP/extensions/com.switchyitchy.cep"
```

## Layout

```
CSXS/manifest.xml        CEP manifest
index.html               panel shell
index.js                 panel UI and flows
styles.css               dark panel theme
jsx/CSInterface.js       minimal CEP bridge
jsx/host.jsx             ExtendScript host, SI_dispatch router
certificate/             self-signed signing certificate
tools/build-zxp.sh       staged, signed build
tools/ZXPSignCmd         Adobe CEP signing tool
tools/install-dev.sh     unsigned dev install into CEP extensions
preview.js               browser-only mock host (not packaged)
preview-frame.html       460 × 720 browser harness (not packaged)
```

## Host contract

The panel talks to After Effects through one router:
`SI_dispatch(action, encodeURIComponent(JSON.stringify(payload)))`.
Blocking `alert()`/`confirm()` calls from 2.9.1 are replaced by explicit
`{ok:false, code:"CONFIRM", ...}` responses; the panel confirms and repeats the
action with `force:true`. Undo groups, registries, expression prefixes and
Essential Graphics keys are unchanged.

## Not included

- No platform-specific binaries or Node.js runtime.
- No migration of existing 2.9.1 metadata is required; existing rigs open as-is.
