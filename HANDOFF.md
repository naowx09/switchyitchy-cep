# SwitchyItchy — Handoff

**Snapshot:** 2026-12-16  
**Current release:** `3.4.12` · build `3.4.12_cep_23`  
**GitHub:** https://github.com/naowx09/switchyitchy-cep  
**Latest release:** https://github.com/naowx09/switchyitchy-cep/releases/tag/v3.4.12  
**Branch:** `main`

This file is the starting point when moving the project to another computer. The source, built ZXP, Git history, and signing material are included in the handoff package.

---

## 1. What SwitchyItchy is

SwitchyItchy is an Adobe After Effects CEP panel for turning a character rig into simple controls:

- **Master Controls** group a rig.
- **Switches** control artwork through dropdowns or sliders.
- **Colors** link fills/strokes to one master color.
- **Essential Properties** exposes published precomp controls in a read-only view.
- **Publish** sends eligible controls to Essential Graphics.
- **Thumbnails** preview each switch state and can be scaled from large cards to a compact list.

The current UI supports keying, live key, controller auto-load, a session lock, update notifications, and list-view drag/reorder.

---

## 2. First 10 minutes on the new computer

### Option A — work from the package

1. Extract `SwitchyItchy_3.4.12_B023_Handoff.zip`.
2. The source is in `source/SwitchyItchy_CEP/`.
3. Read `source/SwitchyItchy_CEP/README.md` for installation and use.

### Option B — clone from GitHub

```powershell
git clone https://github.com/naowx09/switchyitchy-cep.git
cd switchyitchy-cep
```

The Git bundle included in this package can also recreate the repository offline:

```powershell
git clone SwitchyItchy_3.4.12_B023.git.bundle switchyitchy-cep
```

### Verify the build environment

- After Effects 2020 or newer (AEFT 17+).
- Node.js is optional; it is used by the build script for syntax checks.
- Windows build: `tools/build-zxp.ps1`.
- macOS build: `tools/build-zxp.sh`.
- The macOS build needs `node`, `xmllint`, and an executable `tools/ZXPSignCmd`.

### Install the development copy

Windows:

```powershell
.\tools\install-dev.ps1
```

macOS:

```sh
./tools/install-dev.sh
```

Then restart After Effects and open **Window → Extensions → SwitchyItchy**.

### Runtime test

In After Effects, run **File → Scripts → Run Script File…** and select `tools/selftest.jsx`.

Expected current result:

```text
PASS: 160   FAIL: 0
```

The log is written to `tools/selftest.log`.

---

## 3. Source map

| Path | Role |
| --- | --- |
| `CSXS/manifest.xml` | CEP manifest, version, AE host range |
| `index.html` | Panel shell and update bar |
| `index.js` | UI, rendering, modals, menu, thumbnails, drag/drop, update check |
| `styles.css` | Dark panel theme and responsive thumbnail layouts |
| `jsx/host.jsx` | ExtendScript host router and After Effects operations |
| `jsx/CSInterface.js` | CEP bridge |
| `preview.js` | Development-only mock host |
| `preview-frame.html` | 460×720 browser preview harness |
| `tools/build-zxp.ps1` | Windows signed build |
| `tools/build-zxp.sh` | macOS signed build |
| `tools/install-dev.ps1` / `.sh` | Development install |
| `tools/selftest.jsx` | 160-check AE runtime test |
| `mockups/` | UI/UX reference mockups |
| `dist/` | Built ZXP, checksum, verification output |
| `certificate/` | Local signing certificate — **private, not committed** |

---

## 4. Versioning and release workflow

Current version points:

- `CSXS/manifest.xml` → `ExtensionBundleVersion` and extension `Version`
- `index.js` → `VERSION` and `BUILD_ID`
- `jsx/host.jsx` → `VERSION` and `BUILD_ID`
- `preview.js` → `BUILD_ID` and `version`
- `tools/selftest.jsx` → expected version
- `README.md` → current package filename
- `tools/build-zxp.ps1` and `tools/install-dev.ps1` headers

Build:

```powershell
.\tools\build-zxp.ps1
```

macOS:

```sh
./tools/build-zxp.sh
```

The build checks syntax, stages only production files, signs the ZXP, verifies the signature, and writes the checksum.

Publish a GitHub release:

```powershell
gh release create v3.4.13 `
  "dist\SwitchyItchy-3.4.13.zxp" `
  "dist\SwitchyItchy-3.4.13.sha256" `
  --target main `
  --title "SwitchyItchy 3.4.13" `
  --notes-file "release-notes.md"
```

---

## 5. Current implemented state

### Panel and controls

- Card-based workspace with Master Control and control cards.
- Whole-card drag for reordering controls and switch Items.
- Inline rename for controller, Switch, Color, Item, and detail titles.
- Dropdown and slider Switch types with keyframe-preserving conversion.
- Color picker, linked properties, Paste Color, and Color combine.
- Publish focus page for Essential Graphics.

### Controller header

- Single `⋯` menu for Load Selected Layer, New Master Control, Show in Timeline, Show in Effect Controls, Publish, and Remove.
- Blue Publish entry above the destructive Remove entry.
- Session lock beside `⋯`; locked auto-load is suppressed and explicit loads require confirmation.
- White card flash when a Master Control loads.
- Auto-load when exactly one Master Control null is selected in the Timeline.

### Thumbnail workspace

- Thumbnail scale slider: 60–140%, persisted globally.
- 125–140%: one column; 90–124%: two; 80–89%: three; below 80%: list view.
- Footer is fixed at the bottom; thumbnail area scrolls independently.
- Slider updates are live.
- Grid/list cards keep 30px action buttons.
- List Items are nested cards: row plus linked artwork list inside the same border.
- Item reorder in list view uses the same dashed **Drop here** placeholder as grid cards.
- Artwork rows can be dragged between Items in list view.
- Ctrl/Cmd+click and Live key flash the keyed card/Item.

### Essential Properties

- Load published precomp layer explicitly.
- Read-only Essential controls with dropdown/slider keying.
- Per-switch thumbnail isolation in multi-switch precomps.

### Updates

- Panel checks `https://api.github.com/repos/naowx09/switchyitchy-cep/releases/latest` on startup and every six hours.
- Newer release shows a green bar with **View update** and per-version dismissal.
- Updates are not installed automatically.

---

## 6. Validation and known state

- AE self-test: **160/160 PASS** on AE 27.0x78.
- Last build: `3.4.12_cep_23`.
- Signed ZXP: `dist/SwitchyItchy-3.4.12.zxp`.
- SHA-256: `673a81312f2e3e676a07e0a86a20b5904fe20cae7a3928894aceb2424c0bc8df`
- GitHub release `v3.4.12` is public and contains the ZXP and checksum.

### Signing

The current certificate is self-signed:

```text
CN=SwitchyItchy
OS Trusted: false
```

It is fine for development and the aescripts ZXP/UXP Installer when **Enable Debugging** is enabled for CEP 8–12. It is not trusted for normal no-debug installation.

A future release can use a CA-issued code-signing `.p12` or Adobe Exchange distribution. Do not commit signing passwords.

---

## 7. Decisions worth preserving

- One ExtendScript router: `SI_dispatch(action, payload)`.
- Registry/expression formats remain compatible with SwitchyItchy 2.9.1.
- Thumbnails render through duplicated compositions; user comps/keys are not modified.
- Thumbnail cache is keyed by artwork set, not slot position.
- Auto-load is limited to exactly one selected Master Control null.
- Essential precomps are never auto-loaded; loading them is explicit.
- Lock is session-only and clears when controller/context changes.
- Menu destructive actions use confirmation; no blocking browser alerts.
- Update notifications never block or freeze the panel.

---

## 8. Useful paths

Project root on the original computer:

```text
C:\Users\nicho\OneDrive\Documents\Default Project\SwitchyItchy_CEP
```

Built ZXP:

```text
dist\SwitchyItchy-3.4.12.zxp
```

Development CEP copy:

```text
%APPDATA%\Adobe\CEP\extensions\com.switchyitchy.cep
```

Thumbnail cache:

```text
%APPDATA%\Caches\SwitchyItchy\thumbs
```

macOS cache:

```text
~/Library/Caches/SwitchyItchy/thumbs
```

---

## 9. Open items and next steps

- Obtain a CA-issued code-signing certificate or Adobe Exchange distribution path if no-debug installation is required.
- Test the package on a clean Windows and clean macOS install.
- Review the update bar on a fresh 3.4.12 install after a newer release is published.
- Continue UI/UX polish as requested.
- Update this handoff file after any significant architectural change.

---

## 10. Commit and release fingerprint

- Code commit before handoff: `eeff217` — `3.4.12_cep_23: list key highlight and highlighted Publish menu item`
- Handoff documentation commit: see `git log -1` in the extracted repository.
- Release tag: `v3.4.12`
- Repository: https://github.com/naowx09/switchyitchy-cep
