# SwitchyItchy 3.4.7 (CEP)

SwitchyItchy is a character-rig control panel for Adobe After Effects. Version 3.4.7
continues the CEP (Common Extensibility Platform) rewrite of the ScriptUI panel
`SwitchyItchy 2.9.1.jsx`, with the same Switch, Color, controller, registry,
expression and Essential Graphics contracts.

- **Host:** After Effects 2020 or newer (AEFT 17.0+, CEP/CSXS 11)
- **Bundle:** `com.switchyitchy.cep`
- **Built package:** `dist/SwitchyItchy-3.4.7.zxp`
- **Compatibility marker:** metadata and expressions remain compatible with 2.9.1

## Fixes in 3.4.7

- Controller load feedback now flashes the whole header card — icon, name, meta,
  lock, and menu — with a brief translucent white wash and soft inset outline.
  This replaces the earlier blue icon/name pulse, which was too subtle on the
  blue-accented dark theme.

## Fixes in 3.4.6

- The controller row pulses its icon and name whenever a Master Control is loaded,
  including auto-load and first boot, so the active controller is obvious.
- A lock button beside the `⋯` menu pins the panel to the current Master Control.
  While locked, selecting another controller null in the Timeline does not
  auto-load it.
- Choosing Load Selected Layer, New Master Control, or Adopt Selected while locked
  asks for confirmation before unlocking and replacing the active controller.
- The lock is session-only and clears if the controller or composition changes.

## Fixes in 3.4.5

- Essential workspace header is simplified: the subtitle is just `Precomp`;
  repeated source name and `Read-only` text are removed while the lock and
  `Read-only` remain once in the Controls header.
- Controller rows in Local and Essential workspaces now use a single `⋯` header
  menu for Load Selected Layer, New Master Control, Show in Timeline, Show in
  Effect Controls, and (Local only) Remove Master Control.
- Color and Local Switch detail headers use the same `⋯` menu; linked-property
  row buttons and the single Essential detail action stay direct icons.
- Selecting a single Master Control null in the Timeline auto-loads it in the
  local workspace. Multi-selection and Essential mode stay untouched.
- Control-card action icons are always visible; their button outlines appear
  only on hover.

## Fixes in 3.4.4

- Essential state thumbnails now isolate the loaded switch in multi-switch
  precomps. The renderer matches the Essential Property to its own controller
  effect (instead of assuming the first controller in the precomp) and drives
  keyed layer overrides in lockstep with the duplicated source, so other
  switches' artwork no longer appears in the previews.

## Fixes in 3.4.3

- Essential workspace control cards now use the same 10px separation as the main
  workspace.
- Essential state thumbnails isolate the loaded switch: a duplicated source
  precomp is soloed down to that switch's linked artwork, so other switches'
  artwork no longer appears in the preview.

## Fixes in 3.4.2

- Removed the gradient circles from the empty-state hero icons; they are flat
  icons now.
- Aligned the lock icon and Read-only labels consistently.
- Essential state cards now use the same 236px height as main Switch cards.
- Removed the redundant dotted grip from workspace control cards; whole-card
  dragging still reorders them.
- Removed the Exit Essential button; use the circular Load button to load another
  layer, or the circular **+** to create a Master Control.

## Fixes in 3.4.1

- Essential workspace now uses the same controller row as the local workspace:
  circular Load button on the left, flat identity in the middle, circular New
  Master Control button on the right.
- Master Control identity is flat (no bordered card or gradient bar).
- Essential control cards use the correct two-column layout, so their titles
  display properly.
- Creating or adopting a Master Control exits Essential mode automatically.
- Side Load / New Master Control buttons are circular.

## What's new in 3.4.0

- **Essential Graphics precomp hub (read-only).** Select a published precomp
  layer in a parent composition and click **Load Selected Layer**; its exposed
  dropdown and slider Essential Properties become switch controls you can key
  at the playhead.
- Essential switches use the same Ctrl/Cmd+click and Live key behaviour, with
  the yellow key flash. Drop-down keys use HOLD; slider keys use LINEAR.
- State thumbnails are rendered from a duplicate of the parent composition with
  the precomp layer soloed, then cropped to that layer's placement.
- Labels come from the source SwitchyItchy rig registry when available, otherwise
  from the Essential Property's dropdown parameters / slider range.
- Read-only: renaming, adding/removing items, type conversion, artwork editing,
  publish and colour editing are locked in Essential mode. Use **Exit Essential**
  to return to the local Master Control workspace.
- "No Master Control" splash now offers **Load Selected Layer**, so a parent
  composition with only an Essential precomp can be used directly.

## Fixes in 3.3.1

- **Add Empty Item** now always creates an empty Item, ignoring any selected
  artwork layers in the Timeline.
- **Remove Item** works on keyed switches, remapping keyframe values and keeping
  key times and interpolation.
- The toolbar **+ Add item** button is back beside Drop-down/Slider; the grid-end
  circular **+** remains too.
- **Paste Color** works on selected Shape Layers directly (fills/strokes inside
  the layer are target properties), as well as on selected color properties.
- Regression checks for these cases were added to `tools/selftest.jsx`.

## What's new in 3.3.0

- The toolbar Render thumbnails button turns into a bright blue button whenever
  previews need rendering (first time, artwork changed, failed preview) and
  returns to a flat icon once rendered. The footer render button and per-card
  refresh buttons are removed.
- A large circular **+** tile at the end of the thumbnail grid adds Items; the
  toolbar Add item button is removed.
- Boxed action-button treatment on Switch/Color control cards, detail headers
  and Color linked rows.
- Card reordering uses a dedicated floating preview that follows the pointer.
- Flipped artwork lists return to the thumbnail after 6 seconds without
  interaction (paused while hovering, editing, dragging or in a modal).
- Drop-down ↔ Slider conversion preserves keyframes with values remapped and
  interpolation set to HOLD / LINEAR for the new type.
- Color page now has two wide tiles below Set Color: **Link selected** and
  **Paste Color** (one-time paint, no link).
- Modals are simplified across the panel: no uppercase kicker/double titles, no
  explanatory paragraphs, compact selection boxes with a refresh icon, and
  disabled primary actions when nothing is selected.
- All prior 3.2.0 card layout, keying, Live key, thumbnail and drag work is kept.

## Install

1. Quit After Effects.
2. Download the signed package from the
   [latest GitHub release](https://github.com/naowx09/switchyitchy-cep/releases/latest)
   and double-click `SwitchyItchy-3.4.7.zxp`.
3. In After Effects, open **Window → Extensions → SwitchyItchy**.

For a local build, the package is at `dist/SwitchyItchy-3.4.7.zxp`; on macOS install it with:

   ```sh
   "/Library/Application Support/Adobe/Adobe Desktop Common/RemoteComponents/UPI/UnifiedPluginInstallerAgent/UnifiedPluginInstallerAgent.app/Contents/MacOS/UnifiedPluginInstallerAgent" --install "dist/SwitchyItchy-3.4.7.zxp"
   ```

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

- `dist/SwitchyItchy-3.4.7.zxp`
- `dist/SwitchyItchy-3.4.7.sha256`
- `dist/verify-3.4.7.txt`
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
