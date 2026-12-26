# WearCast 🌤️👕

A fully offline-capable Progressive Web App (PWA) that checks your local weather and recommends clothing based on your personalized temperature thresholds. Built with SvelteKit, TailwindCSS v4, Open-Meteo, and Capacitor (for Android APK generation).

## Features
- **Fully Local & Private**: Weather config and preferences strictly saved to `localStorage`.
- **Offline PWA**: Uses service workers to work seamlessly offline, cache UI assets, and install to your home screen.
- **No API Keys**: Uses Open-Meteo's free geocoding and weather APIs to fully bypass CORS and backend proxies.
- **Dark Mode**: Fully supports manual toggling or system `prefers-color-scheme`.
- **Android APK**: Native device wrapper through Capacitor.

## Development Setup

Install dependencies via `pnpm`:

```sh
pnpm install
```

Start the Vite development server:

```sh
pnpm run dev
```

## Static Web Build (GitHub Pages)

To compile the application as a strict Single Page Application (SPA / Static Web Assets):

```sh
pnpm run build
```
This will output everything into the `build/` directory. (Note: This repository contains a GitHub Actions workflow to automatically deploy this `build/` folder to GitHub Pages when pushing to the `main` branch).

## Android Native Build (Capacitor)

Capacitor wraps the web build in a native Android WebView.

**1. Sync web assets with native code**  
Every time you make changes to the Svelte codebase, you need to build the frontend and sync it to the Android platform folder:
```bash
pnpm run build
pnpm exec cap sync android
```

**2. Open Android Studio**  
To open the Android project in Android Studio (for compilation to `.apk`, running on an emulator, or direct device debugging):
```bash
pnpm exec cap open android
```

In Android Studio, let Gradle sync complete, and click the **Run** button to launch the APK in your emulator or physical device.

## Automatic Releases (GitHub Actions)

The `.github/workflows/release.yml` workflow automatically compiles a release Android APK (with SHA-256 checksum) and publishes a GitHub Release whenever:
- You push a version tag matching `v*` (e.g. `git tag v1.0.0 && git push origin v1.0.0`),
- You bump `"version"` in `package.json` on `main` to a version whose `v<version>` tag does not yet exist, or
- You manually trigger **Actions → Release Android APK** (`workflow_dispatch`).

### Production APK Signing (Recommended)

To sign release APKs with a persistent key (required for in-place upgrades on Android), generate a keystore locally and add four repository secrets under **Settings → Secrets and variables → Actions**:

```bash
keytool -genkeypair -v -keystore wearcast-release.keystore \
  -alias wearcast -keyalg RSA -keysize 2048 -validity 10000
base64 -w 0 wearcast-release.keystore
```

| Secret | Description |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Base64-encoded contents of `wearcast-release.keystore` |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | Key alias (e.g. `wearcast`) |
| `ANDROID_KEY_PASSWORD` | Key password |

If these secrets are not configured yet, the workflow still builds a release APK signed with a temporary debug key (`WearCast-<tag>-release-debugsigned.apk`) so it can be installed for testing immediately.

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.
