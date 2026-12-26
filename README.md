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
