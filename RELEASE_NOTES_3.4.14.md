# SwitchyItchy 3.4.14

**After Effects 2020+ · Windows & macOS · Build `3.4.14_cep_41`**

## Download
- [`SwitchyItchy-3.4.14.zxp`](https://github.com/naowx09/switchyitchy-cep/releases/download/v3.4.14/SwitchyItchy-3.4.14.zxp)
- [`SwitchyItchy-3.4.14.sha256`](https://github.com/naowx09/switchyitchy-cep/releases/download/v3.4.14/SwitchyItchy-3.4.14.sha256)
- SHA-256: `74e34b2c87e3294d2e633b3e6cd127fbc584951011e0f29729cc76f33393735e`

## What's new
- **Load Control picker** - the active-composition picker (**Load Control → Controls in “Comp”**) lists Master Controls in cyan and Essential Properties precomps in bright green, with count chips and ownership/type badges. A separate **Choose a Composition** picker lists project compositions that contain controls with `All / Master Control / Essential` filter pills, and offers **Back** from a composition's controls.
- **Live picker refresh** - while a picker is open, selecting another composition in After Effects updates it in place. Switching to a composition with controls reloads that composition's controls; switching from a composition's controls to an empty composition closes the picker to its splash.
- **Auto-load rules** - an unlocked composition with one loadable target auto-loads it; with two or more it opens the Load Control picker; an empty composition shows only the splash. Selecting a single loadable layer in the Timeline auto-loads it too, and selecting a single Master Control layer switches back.
- **Clearer empty states** - the empty-composition splash now reads “No controls in ‘Comp’” with one short body line and **New Master Control** / **Choose another composition…** buttons. The no-active-composition splash uses **Choose a Composition…** to open the project picker directly.
- **Persistent lock** - the session lock stays pinned to its Master Control or Essential Properties precomp while you switch compositions. Selection-based rig edits are guarded while the locked composition is not active, and loading another control still asks **Panel Locked → Unlock & Continue**.
- **Essential Properties polish** - Essential Properties use bright green for badges, tiles, lock controls and success cues, with the same session lock as Master Controls.
- **No ambiguous empty picker** - the old “has nothing to load” state that mixed in the project composition list is gone; project browsing and active-composition controls are visually and textually separate.

## Install
1. Quit After Effects and open `SwitchyItchy-3.4.14.zxp`.
2. Reopen After Effects and choose **Window → Extensions → SwitchyItchy**.

If After Effects refuses the self-signed package, enable CEP debug mode - see the [README](https://github.com/naowx09/switchyitchy-cep#install).
