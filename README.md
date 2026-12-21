# SwitchyItchy

SwitchyItchy is an After Effects panel that turns a character rig into simple, friendly controls.

Instead of digging through layers and effect properties, you get a clean set of dropdowns, sliders and colours. Build a Master Control, link artwork to it, and use it like a small character control panel right inside After Effects.

## What it does

- **Master Controls** keep a whole rig in one place.
- **Switches** group artwork into dropdown items or slider states.
- **Colours** link fills and strokes to one master colour.
- **Essential Properties** lets you control published precomp layers in a read-only view, with the same session lock as Master Controls. When you select an unlocked composition, a single Essential Properties precomp loads automatically; when there are several, the Load Control picker opens for that composition. Selecting a single Essential precomp layer in the Timeline auto-loads it, and selecting a single Master Control layer switches back.
- **Persistent lock** pins the panel to the locked Master Control or precomp for the session, even while you switch compositions. Selection-based rig edits are guarded while the locked composition isn't active.
- **Load Control picker** opens automatically when an unlocked composition has more than one loadable target (any mix of Master Controls and Essential Properties precomps); a composition with exactly one auto-loads it. The active-composition picker is titled **Load Control** and lists **Controls in “Comp”** (Master Controls in cyan, Essential Properties precomps in bright green) with count chips. A separate **Choose a Composition** picker lists project compositions that contain controls with `All / Master Control / Essential` filter pills; it opens when no composition is active, from the empty-composition splash button, or via **Back** from a composition's controls. While either picker is open it follows the composition selected in After Effects: switching to a composition with controls updates the picker in place, and switching from a composition's controls to an empty composition closes the picker to that composition's **No controls** splash. An empty composition shows only the splash (title `No controls in “Comp”`, one short body line, `New Master Control` and `Choose another composition…` buttons) and never opens the picker automatically.
- **Publish** pushes eligible controls to Essential Graphics.
- **Keying** lets you key controls at the playhead with Ctrl/Cmd+click or Live key.
- **Thumbnail scale** lets you resize preview tiles from large cards to a compact list view.

## Install

1. Quit After Effects.
2. Install [ZXP Installer](https://aescripts.com/learn/zxp-installer/) from aescripts.
3. Download the latest `SwitchyItchy-*.zxp` from the [Releases page](https://github.com/naowx09/switchyitchy-cep/releases/latest).
4. Drag the downloaded `.zxp` file into ZXP Installer to install it.
5. Open After Effects, then choose **Window → Extensions → SwitchyItchy**.

The same package works on both Windows and macOS. If the extension doesn't appear straight away, restart After Effects.

## Quick start

1. Open the composition that contains your rig.
2. Select a layer and create a **Master Control**, or use **Load Control…** to pick an existing Master Control or Essential Properties precomp — even with nothing selected.
3. Select artwork layers and add a **Switch**. Choose dropdown or slider and give each state a clear name.
4. Add a **Color** and link the fills or strokes you want to control.
5. Key a control with **Ctrl/Cmd+click**, or turn on **Live key** and click a tile.
6. **Double-click** a Switch item to switch to it without adding a key; switching and keying both reveal the control in the Timeline.
7. Use **Publish to Essential Graphics** when you want to expose controls in a precomp.

## Requirements

- After Effects 2020 or newer (AEFT 17.0+, CEP/CSXS 11)
- Windows or macOS
- No extra runtime or package installation is required

Metadata and expressions remain compatible with SwitchyItchy 2.9.1.

## Updates

SwitchyItchy checks the public GitHub release feed when the panel opens and periodically while it is running. The top bar shows the current version and build (for example `v3.4.17 · build 46`); hover over it for the full build ID, and splash footers show the same label. If a newer version is available, a slim green bar appears above the workspace with a **Download update** action. Clicking it downloads the release ZXP and its SHA-256 checksum, verifies the checksum, saves the package to your Downloads folder, and shows **Open Installer**, **Show in Folder**, and **Release Page** options. Installing still updates the extension separately, so fully quit and reopen After Effects after running the installer. Updates are not applied silently and your current version keeps working until you install the new package.

## Credits

- Wordmark: Grape Soda by jeti ([fontenddev.com](https://fontenddev.com/fonts/grape-soda)), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Converted to flat two-tone SVG outlines; the font file is not bundled.

## Development

The panel is a CEP extension built with plain HTML, CSS and JavaScript. The After Effects bridge lives in `jsx/host.jsx`.

- `tools/build-zxp.ps1` — Windows build
- `tools/build-zxp.sh` — macOS build
- `tools/selftest.jsx` — in-After Effects runtime self-test
- `tools/install-dev.ps1` / `tools/install-dev.sh` — development install

Run the build script from the project root. The signed package is written to `dist/`.

For version history, see [Releases](https://github.com/naowx09/switchyitchy-cep/releases).
