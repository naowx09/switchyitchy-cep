# SwitchyItchy 3.4.13

**Build:** `3.4.13_cep_31`  
**Compatibility:** After Effects 2020+ (AEFT 17.0+, CEP/CSXS 11), Windows and macOS  
**Metadata compatibility:** expressions and project metadata remain compatible with 2.9.1.

## Downloads

- `SwitchyItchy-3.4.13.zxp`
- `SwitchyItchy-3.4.13.sha256`

ZXP SHA-256: `ca059cf0e75d15476d80d5d521380bdbadd776f600f9f764490899c6802be25a`

---

## What's new since 3.4.12

### Flat UI pass
- Removed decorative gradients, glows, text shadows and backdrop blurs across the panel.
- Buttons, status indicators and highlights now use flat colours; focus rings stay crisp and flat.
- Gradients remain only where functional: the colour picker's saturation/brightness square and hue strip.
- More visible enabled **Revert** button on the colour page (flat outline, accent hover).

### Grape Soda wordmark
- “SWITCHY ITCHY” is now set in **Grape Soda** (by jeti, CC BY 4.0) as flat two-tone SVG outlines — `SWITCHY` `#6BDCFF`, `ITCHY` `#339EFF` — in `assets/wordmark.svg`. No font file is bundled.
- `tools/make-wordmark.py` regenerates the outlined wordmark from a licensed font file.
- Attribution added to the README.

### Full-panel splash pages
- Loading, no active composition, no Master Control and connection-error states are now full-panel splash pages.
- Header bar, empty-state icons and brand rail are hidden; the two-tone wordmark is centred.

### Header, type and icon consistency
- 52px header alignment and lock/menu positions unified across Workspace, Switch, Color, Essential and Publish pages.
- Type scale standardised to 15 / 12 / 10 / 9px with 400 / 600 / 700 weights.
- All icons standardised to one lucide-style set at `stroke-width: 1.8`; neutral icon tiles share one recipe; dashed card-sized add-item slot in the Switch grid.
- Fixed a tooltip that could persist after clicking Back.

### Switch controls
- **Double-click** any item in grid, compact, large or list view to switch the control to that item without keying — flat cyan confirmation flash, toast, and no accidental key when Live key/modifier-click keying is deferred.
- **Timeline reveal:** switching, Live key click, Cmd/Ctrl+click and Essential keying now select the owning layer/property and expand the Timeline via AE's reveal commands so keyframes are visible.
- List view item titles can be renamed; detail-page title rename hit boxes now hug the text width.
- Keyframed switches only update an existing key at the playhead; double-click switching never adds a key.

### Essential Properties
- Colour controls are supported in Essential mode: neutral swatch card, **COLOR** chip, hex and a trailing keyframe button.
- Clicking the swatch (or card body) opens a live colour modal: picker edits apply to the precomp property immediately and are throttled. **Cancel / X / Esc / backdrop** revert to the original colour; **Done** keeps it. Keying a colour happens explicitly from the card's keyframe button.
- Essential switch controls also support double-click switching without keying and show keyed/switched flashes in cards and list rows.

### Live colour page
- Normal Color controls now update the Master Color live while dragging/typing, so linked fills and strokes follow in the composition viewer.
- Picker buttons are **Revert** and **Set Color**: Revert restores the colour from when the page was opened (or last Set Color); Set Color commits the current colour as the new baseline.
- Navigating Back away from the Color page without Set Color reverts the live preview to the baseline.

### Publish to Essential Graphics
- Fixed target composition handling: publishing now goes to the composition selected in the Target composition list, not the current composition.
- Pushing to a composition that is not the current one asks for confirmation (`Push to Target` / `Cancel`).

## Fixes
- Publish target lookup no longer falls back to the current composition for string target IDs.
- Switch list-view item titles are rename buttons again.
- Tooltips no longer linger after view changes.

## Notes
- ZXP is self-signed with the local SwitchyItchy certificate (`CN=SwitchyItchy`), not an Adobe-trusted certificate; use CEP debug mode or the Unified Plugin Installer Agent if After Effects refuses the package.
- Existing `v3.4.12` release and tag remain unchanged.
