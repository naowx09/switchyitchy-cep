# SwitchyItchy 3.0.0 — Handoff

**Snapshot:** 2026-12-14 · build `3.0.0_cep_5` · ZXP built and signed
**Tested on:** macOS, After Effects 27.0 (2027)
**Package:** `SwitchyItchy-3.0.0.zxp`
**SHA-256:** `3966e654cf48032f4f9be8d947056dfe59414f071dda4adca46706defd297af9`

This folder is self-contained. Read this first, then `README.md`.

---

## 1. What this is

A CEP rewrite of the After Effects ScriptUI panel **SwitchyItchy 2.9.1**, with the same
Switch / Color / Master Control / registry / expression / Essential Graphics contracts,
and a new card-based UI.

- Host: After Effects 2020+ (`AEFT [17.0,99.9]`, CEP/CSXS 11.0)
- Bundle: `com.switchyitchy.cep`, panel id `com.switchyitchy.cep.panel`
- No Node.js, no platform binaries inside the extension

---

## 2. First 10 minutes tomorrow (Windows)

1. **Install the signed package.** Either double-click `SwitchyItchy-3.0.0.zxp`, or run:

   ```powershell
   & "C:\Program Files\Common Files\Adobe\Adobe Desktop Common\RemoteComponents\UPI\UnifiedPluginInstallerAgent\UnifiedPluginInstallerAgent.exe" --install ".\SwitchyItchy-3.0.0.zxp"
   ```

2. **Allow the self-signed certificate.** In PowerShell:

   ```powershell
   foreach ($v in 11,12,13) {
       New-Item -Path "HKCU:\Software\Adobe\CSXS.$v" -Force | Out-Null
       New-ItemProperty -Path "HKCU:\Software\Adobe\CSXS.$v" -Name PlayerDebugMode -Value 1 -PropertyType String -Force | Out-Null
   }
   ```

3. Restart After Effects.
4. **Window → Extensions → SwitchyItchy**.
5. Optional sanity check: **File → Scripts → Run Script File…** → `tools/selftest.jsx`.
   The log is written to `tools/selftest.log`. Expect `PASS: 138   FAIL: 0`.

If the panel does not appear, see §7.

---

## 3. Current state

### Implemented

- Workspace with a Master Control card and control cards.
- **Load** arrow (loads the Master Control layer selected in the Timeline) and **+** (new Master Control).
- Inline rename: click the title of the Master Control, a Switch, a Color, an Item, or the detail page title. Enter commits, Escape cancels.
- Switch creation: `Consolidate` (one master color) vs `Split by color` (one per distinct color), with live counts.
- Switch page: item list + **thumbnail board**, frame-0 thumbnails cropped to the linked artwork, per-item refresh, click a tile to key at the playhead (dropdown hold, slider linear).
- Color page: SV square + hue strip + preview + R/G/B/Hex, Set Color.
- Color merge gesture: drag the merge handle on a Color card onto another Color.
- Drag reordering with a card-sized **Drop here** placeholder.
- Drag an artwork name onto another Item to move the layer.
- Publish is a full-screen focus view; pushing to Essential Graphics only happens there. `Pushed` ticks stay on cards.
- 2.9.1 metadata, expressions, controller identity and EG keys are unchanged.

### Known issues / caveats

- **Self-signed certificate.** ZXP installs only with CEP `PlayerDebugMode` enabled. Not Adobe-trusted.
- **Thumbnails are frame-0 stills**, not live previews.
- **3D layers** fall back to full-composition thumbnail crops (2D and parented 2D are cropped).
- **Thumbnail rendering is asynchronous.** AE writes the PNG shortly after `saveFrameToPng`; the panel retries image loads. Files cache in `~/Library/Caches/SwitchyItchy/thumbs` on macOS; on Windows the same code resolves under `AppData\Caches\SwitchyItchy\thumbs` (created automatically, because it uses `Folder.userData.parent`). If that path is unsuitable, change `thumbFolder()` in `jsx/host.jsx`.
- **One undo entry per thumbnail batch** and per key/artwork move.
- No automated test runs on Windows yet. The PowerShell build/install scripts are provided but have not been executed on a Windows machine.
- Within one Item, artwork order is Timeline stacking order and has no rig meaning; move layers between Items instead.

---

## 4. Source map

| Path | Role |
| --- | --- |
| `CSXS/manifest.xml` | CEP manifest, bundle/version, host range, geometry |
| `index.html` | panel shell; the dev `preview.js` tag is stripped by both build scripts |
| `index.js` | panel logic: rendering, modals, drag, thumbnails, publish, polling |
| `styles.css` | full dark theme |
| `jsx/CSInterface.js` | minimal CEP bridge |
| `jsx/host.jsx` | ExtendScript host; single `SI_dispatch(action, payload)` router |
| `tools/build-zxp.sh` | macOS/bash: syntax check, stage, sign, verify, hash |
| `tools/build-zxp.ps1` | Windows/PowerShell equivalent |
| `tools/ZXPSignCmd` | macOS signing tool |
| `tools/win64/ZXPSignCmd.exe` | Windows signing tool (x64) |
| `tools/install-dev.sh` | macOS dev copy + `.debug` port 13900 |
| `tools/install-dev.ps1` | Windows dev copy + `.debug` + registry |
| `tools/selftest.jsx` | 138-check host self-test, run inside AE |
| `preview.js` + `preview-frame.html` | browser mock harness at 460×720 (never packaged) |
| `certificate/` | `SwitchyItchy.p12`, password file, notes |

---

## 5. Build and sign

### Windows (PowerShell)

```powershell
.\tools\build-zxp.ps1
```

Requires the Windows `ZXPSignCmd.exe` (included) and optionally Node.js for syntax checks.
Reads the password from `certificate\p12-password.txt` or `SI_P12_PASSWORD`.

### macOS (bash)

```sh
./tools/build-zxp.sh
```

Outputs:

- `dist/SwitchyItchy-3.0.0.zxp`
- `dist/SwitchyItchy-3.0.0.sha256`
- `dist/verify-3.0.0.txt`
- `dist/staging/SwitchyItchy/` (unsigned staged files)

**Version bumping:** change `ExtensionBundleVersion` in `CSXS/manifest.xml`, `VERSION` in
`jsx/host.jsx` and `index.js`, and bump `BUILD_ID` in both. The build scripts refuse a
version mismatch.

---

## 6. Development install

### Windows

```powershell
.\tools\install-dev.ps1
```

Copies the built ZXP to `%APPDATA%\Adobe\CEP\extensions\com.switchyitchy.cep`, writes a
`.debug` file for Chrome DevTools on `127.0.0.1:13900`, and sets `PlayerDebugMode`.
Restart After Effects, then open the panel.

### macOS

```sh
./tools/install-dev.sh
```

Remove the dev copy later:

```powershell
Remove-Item -Recurse -Force "$env:APPDATA\Adobe\CEP\extensions\com.switchyitchy.cep"
```

---

## 7. Troubleshooting

| Symptom | Check |
| --- | --- |
| Panel missing from Extensions | PlayerDebugMode registry keys (§2), AE restarted, folder name exactly `com.switchyitchy.cep` |
| Panel blank / no data | Open a composition; run `tools/selftest.jsx`; check `tools/selftest.log` |
| “Panel and host versions do not match” | `BUILD_ID` differs between `index.js` and `jsx/host.jsx`; rebuild both |
| Thumbnails blank | Wait 1–2s (async write), click a tile's refresh; check the cache folder is writable; 3D layers use full-comp crops |
| Drag does nothing | Grab the grip or artwork name; a plain click is not a drag |

---

## 8. Testing

- **Host:** `tools/selftest.jsx` inside AE → `tools/selftest.log` (138 checks).
- **UI:** open `preview-frame.html` in Chrome; it runs `index.js` against the mock host at
  460×720. The mock is not packaged.
- **Panel E2E (macOS only):** Chrome DevTools Protocol on port 13900; scripts live outside
  this bundle. Ask the previous session if needed.

Current results: 138/138 host, 14/14 thumbnail/crop/drag checks, 60/60 panel E2E
(on the preceding build; unchanged flows), 0 console errors.

---

## 9. Certificate and security

- `certificate/SwitchyItchy.p12` — CN `SwitchyItchy`, valid until 2036-12-11.
- `certificate/p12-password.txt` — the password. **Keep this bundle private.**
- Not Adobe-trusted. For public distribution, replace it with a trusted certificate
  (or Adobe Exchange signing) and re-sign.
- Rotate the certificate and update `p12-password.txt` if this bundle is shared.

---

## 10. Build history

| Build | Focus |
| --- | --- |
| `3.0.0_cep_1` | Initial CEP port, full UI, parity host |
| `3.0.0_cep_2` | UI simplification: no tagline/live/MCT, load arrow, inline titles, picker, publish focus |
| `3.0.0_cep_3` | Thumbnails, board, keying, artwork move, circular add |
| `3.0.0_cep_4` | Crop attempt + artwork-name drag fix |
| `3.0.0_cep_5` | Artwork-bounds crop (manual 2D bounds), portable self-test |

---

## 11. Open items

- Your remaining UI/UX comments (not yet received).
- 3D layer thumbnail bounds.
- Optionally: trusted certificate, Windows runtime test, AE 2020–2026 test.

---

## 12. Decisions worth preserving

- One ExtendScript router (`SI_dispatch`) and one panel state.
- Registry/expression formats are frozen to 2.9.1; do not rename prefixes.
- No blocking `alert`/`confirm`; confirmations are `{ok:false, code:"CONFIRM"}` + `force:true`.
- Empty Switch is an intentional extension; 2.9.1 required artwork.
- Thumbnails render through a duplicated comp so the user's comp/keys are never modified.
- Polling ignores selection-only changes and pauses during drag/modal/input.
