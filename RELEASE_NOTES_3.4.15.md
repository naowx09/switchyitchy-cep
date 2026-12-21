# SwitchyItchy 3.4.15

**After Effects 2020+ · Windows & macOS · Build `3.4.15_cep_43`**

## Download
- [`SwitchyItchy-3.4.15.zxp`](https://github.com/naowx09/switchyitchy-cep/releases/download/v3.4.15/SwitchyItchy-3.4.15.zxp)
- [`SwitchyItchy-3.4.15.sha256`](https://github.com/naowx09/switchyitchy-cep/releases/download/v3.4.15/SwitchyItchy-3.4.15.sha256)
- SHA-256: `9d316091f755783eee3d7e3cf729ca183538e82f182b3795d9c8fa592eeee33b`

## What's new
- **In-panel update download** - the update bar now says **Download update**. Clicking it fetches the latest GitHub release, downloads the `.zxp` package and its `.sha256` checksum, verifies the checksum, and saves the update to your Downloads folder.
- **Update Ready modal** - once verified, the panel offers **Open Installer**, **Show in Folder**, and **Release Page**, with clear guidance to fully quit and reopen After Effects after installing. Updates still are not applied silently; your current version keeps working until you install the new package.
- **Clear update states** - downloading and verifying show progress in the update bar, and checksum or download failures show **Update Failed** with **Try Again** and a release-page fallback.
- **Version and build label** - the top bar now shows the current version and build (for example `v3.4.15 · build 43`), with the full build ID on hover. Splash footers show the same label.

## Install
1. Quit After Effects and open `SwitchyItchy-3.4.15.zxp`.
2. Reopen After Effects and choose **Window → Extensions → SwitchyItchy**.

If After Effects refuses the self-signed package, enable CEP debug mode - see the [README](https://github.com/naowx09/switchyitchy-cep#install).
