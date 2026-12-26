# WearCast

A fully offline-capable Progressive Web App (PWA) and Capacitor Android application that translates local weather and UTCI-calibrated felt temperature into personalized daily outfit recommendations.

## Features
- **Fully Local & Private**: Preferences and per-city forecast caches stay on-device in `localStorage` (stored canonically in SI units and converted at display time).
- **Offline PWA**: Service worker caching with full PNG manifest icons, in-app install prompt, and offline cache fallbacks.
- **No API Keys**: Queries Open-Meteo's free forecast and geocoding APIs directly.
- **Dark Mode**: Supports Light, Dark, and System themes with zero flash on load.
- **Android APK**: Native wrapper via Capacitor with 14-day local alarms and a self-rescheduling WorkManager worker for Day 16+ delivery.

## Development Setup

Install dependencies via `bun` (lockfile: `bun.lock`):

```sh
bun install --frozen-lockfile
```

Start the Vite development server:

```sh
bun run dev
```

Run type checking and unit tests:

```sh
bun run check
bun test
```

## Static Web Build (GitHub Pages)

```sh
bun run build
```

Outputs static assets into `build/`. GitHub Actions automatically verifies types and tests before deploying `build/` to GitHub Pages on pushes to `main`.

## Android Native Build (Capacitor)

```sh
bun run build
bunx cap sync android
cd android && ./gradlew testDebugUnitTest assembleDebug
```

To open the Android project in Android Studio:

```sh
bunx cap open android
```

## Automatic Releases (GitHub Actions)

`.github/workflows/release.yml` automatically builds a release Android APK (with SHA-256 checksum) and publishes a GitHub Release whenever:
- A new commit is pushed to `main` (auto-incrementing the patch version from the latest `v*` tag, or using `package.json`'s `version` when bumped higher),
- A version tag matching `v*` is pushed (e.g. `git tag v1.0.0 && git push origin v1.0.0`), or
- **Actions → Release Android APK** is triggered manually (`workflow_dispatch`).

To sign release APKs with a persistent production key, set `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` under **Settings → Secrets and variables → Actions**. If omitted, the workflow falls back to signing the release APK with a temporary debug key.
