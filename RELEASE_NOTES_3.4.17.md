# SwitchyItchy 3.4.17

**After Effects 2020+ · Windows & macOS · Build `3.4.17_cep_46`**

## Download
- [`SwitchyItchy-3.4.17.zxp`](https://github.com/naowx09/switchyitchy-cep/releases/download/v3.4.17/SwitchyItchy-3.4.17.zxp)
- [`SwitchyItchy-3.4.17.sha256`](https://github.com/naowx09/switchyitchy-cep/releases/download/v3.4.17/SwitchyItchy-3.4.17.sha256)
- SHA-256: `8c7c328fab9cc6d99265af35180e113a4552f85e24bf2609cd90457101008ee2`

## What's fixed
- **Missing downloaded update file** - if the saved `.zxp` in Downloads is deleted or moved after it was verified, the updater now detects it:
  - the update bar falls back to **SwitchyItchy X.Y.Z is available.** / **Download update**
  - **Install update**, **Open Installer**, and **Show in Folder** clear the stale ready state and show **Update Failed** with: “The downloaded update file is missing. It may have been moved or deleted.”
  - actions are **Release Page**, **Close**, and **Try Again** — Try Again re-downloads normally
  - Open Installer and Show in Folder never launch a missing path or show the “Installer opened...” toast when the file is gone
- The update readiness check now also runs when the update bar renders, during update checks, and before re-opening Update Ready.

## Install
1. Quit After Effects and open `SwitchyItchy-3.4.17.zxp`.
2. Reopen After Effects and choose **Window → Extensions → SwitchyItchy**.

If After Effects refuses the self-signed package, enable CEP debug mode - see the [README](https://github.com/naowx09/switchyitchy-cep#install).
