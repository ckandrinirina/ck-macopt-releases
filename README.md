# ck-macopt releases

Downloads for [ck-macopt](https://github.com/ckandrinirina/ck-macopt), a menu bar utility that keeps an Intel MacBook Pro fast: fan control before the CPU throttles, background hog alerts, and what is using your disk.

Get the latest build from the [Releases](../../releases/latest) page: `ck-macopt-macOS-AppleSilicon.zip` (M-chip Macs) or `ck-macopt-macOS-Intel.zip`. Installed copies update themselves from `latest-arm64.json` or `latest-x86_64.json` on this repo's GitHub Pages site.

The app is signed with a self-signed certificate, not notarized: the first open is right-click, Open (see `INSTALL.txt` in the zip).

## How a release is built

The source stays in a private repo. `Release` (`.github/workflows/release.yml`) is started by `scripts/release/release.sh X.Y.Z` over there. It checks the source out at the tag, runs the tests, builds an Apple Silicon app and an Intel app, signs them, opens them once, zips each, publishes the release and then each edition's manifest.

This repo holds only that workflow and this file; both are copied here by `scripts/release/sync_public.py`. Do not edit them here.

Secrets (set once by `scripts/release/setup_public.sh`): `SOURCE_DEPLOY_KEY` (a read-only deploy key of the private repo), `SIGNING_P12`, `SIGNING_P12_PASSWORD`.
