# SwitchyItchy

SwitchyItchy is an After Effects panel that turns a character rig into simple, friendly controls.

Instead of digging through layers and effect properties, you get a clean set of dropdowns, sliders and colours. Build a Master Control, link artwork to it, and use it like a small character control panel right inside After Effects.

## What it does

- **Master Controls** keep a whole rig in one place.
- **Switches** group artwork into dropdown items or slider states.
- **Colours** link fills and strokes to one master colour.
- **Essential Properties** lets you control published precomp layers in a read-only view.
- **Publish** pushes eligible controls to Essential Graphics.
- **Keying** lets you key controls at the playhead with Ctrl/Cmd+click or Live key.
- **Thumbnail scale** lets you resize preview tiles from large cards to a compact list view.

## Install

1. Quit After Effects.
2. Download the latest `SwitchyItchy-*.zxp` from the [Releases page](https://github.com/naowx09/switchyitchy-cep/releases/latest).
3. Double-click the downloaded package to install it.
4. Open After Effects, then choose **Window → Extensions → SwitchyItchy**.

The package is signed with a local self-signed certificate (`CN=SwitchyItchy`), not an Adobe-trusted certificate. If After Effects refuses to load it, enable CEP debug mode, restart After Effects, and try again:

```sh
defaults write com.adobe.CSXS.11 PlayerDebugMode 1
defaults write com.adobe.CSXS.12 PlayerDebugMode 1
```

On macOS, if double-clicking does not install the package, use Adobe's Unified Plugin Installer Agent:

```sh
"/Library/Application Support/Adobe/Adobe Desktop Common/RemoteComponents/UPI/UnifiedPluginInstallerAgent/UnifiedPluginInstallerAgent.app/Contents/MacOS/UnifiedPluginInstallerAgent" --install "/path/to/SwitchyItchy-3.4.12.zxp"
```

The same package works on both Windows and macOS.

## Quick start

1. Open the composition that contains your rig.
2. Select a layer and create a **Master Control**, or load an existing one.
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

SwitchyItchy checks the public GitHub release feed when the panel opens and periodically while it is running. If a newer version is available, a slim green bar appears above the workspace with a link to the release page.

Updates are not installed automatically. Download the latest package from the release page and install it normally.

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
