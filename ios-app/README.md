# Ripasso for iOS (Capacitor)

The iOS app is the same `index.html` as the website, wrapped in a native shell. `scripts/build-www.mjs` makes an iOS-only copy in `www/` that:
- uses the original starter deck in `content/starter-deck.js` (120 cards, 6 sections) instead of the personal Paul Noble deck, which can't ship (see `../APP_STORE.md`)
- bundles its fonts (no network requests; fonts are SIL OFL)
- drops the service worker and web manifest
- adds `src/native.js`: a native backup of all progress (UserDefaults via @capacitor/preferences) with automatic restore, and a daily reminder (local notifications) on the Dashboard
- swaps keyboard hints for touch wording

The website on `main` is not changed by any of this.

## Requirements
- Node 24 or later (Capacitor 9 CLI)
- To build: Xcode 26 or later (Apple requires the iOS 26 SDK for uploads). Either a Mac, or the GitHub Actions workflow `.github/workflows/ios-testflight.yml`, which builds on a GitHub-hosted Mac.

## Build
```
cd ios-app
npm ci
npm run sync        # builds www/ and copies it into ios/
npm run open        # opens Xcode (Mac only)
```
In Xcode: select the App target > Signing & Capabilities > pick your team, then Product > Archive > Distribute App > App Store Connect.

## Project settings already made
- Bundle ID `io.github.bonjobuildz.ripasso`, version 1.0 (1), iOS 16+, iPhone only, portrait only, dark appearance
- App icon 1024 × 1024 (no transparency) and launch screen in `ios/App/App/Assets.xcassets`; sources in `resources/`
- `PrivacyInfo.xcprivacy`: no tracking, no data collected, UserDefaults reason CA92.1 (used by the Preferences plugin)
- `ITSAppUsesNonExemptEncryption = NO`, so no export-compliance question per build

## Screenshots
```
npm i --no-save puppeteer
npx http-server www -p 8124 -s &
node scripts/screenshots.mjs http://127.0.0.1:8124/
python3 scripts/frame.py node_modules/@fontsource/inter/files/inter-latin-600-normal.woff store/screenshots/raw store/screenshots
```

## Tested here
Headless Chrome: the iOS web bundle loads with no errors, shows 6 sections and the new deck; screenshots render. The native layer was tested with mocked plugins (mirror, restore after a wipe, reminder scheduling). Not yet run on a device or simulator, because this environment has no Mac.
