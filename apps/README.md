# Wooplio Native Apps Monorepo (`apps/`)

This directory contains native app scaffolds for all **6 target platforms**, sharing the live Wooplio backend (`https://wooplio.com` for TV Hubs and `https://wooplio.app/play` for Mobile Controllers).

| Directory | Target Platforms | Tech Stack | Connection Transport | Bundle / App ID |
| --- | --- | --- | --- | --- |
| [`apps/mobile/`](./mobile/) | **iOS** (iPhone & iPad) + **Android** (Phone & Tablet) | Capacitor 6 + Native Bridge (Haptics, StatusBar, KeepAwake, Deep Links) | Hosted `https://wooplio.app/play` + WSS | `com.wooplio.app` |
| [`apps/android-tv/`](./android-tv/) | **Android TV / Google TV** + **Amazon Fire TV** | Native Kotlin + Leanback WebView + D-Pad Key Bridge (`androidTv` & `fireTv` flavors) | Hosted `https://wooplio.com` + WSS | `com.wooplio.tv` |
| [`apps/apple-tv/`](./apple-tv/) | **Apple TV (tvOS 17+)** | True Native **SwiftUI** (tvOS forbids `WKWebView`) + CoreImage QR | Direct `wss://wooplio.com/ws` | `com.wooplio.tv` |
| [`apps/roku-tv/`](./roku-tv/) | **Roku TV** | True Native **BrightScript + SceneGraph** (Roku has no WebView/WS) | HTTP Room Bridge (`https://wooplio.com/api/tv/rooms`) | Roku Channel Package |

---

## 1. iOS (iPhone & iPad) + Android (Phone & Tablet) — `apps/mobile/`

**Prerequisites:** Node 22+, Xcode 15+ (macOS, for iOS/iPadOS), Android Studio (for Android/Tablet).

```bash
cd apps/mobile
npm install
npx cap add ios
npx cap add android
npx cap sync

# Open in native IDEs to sign & build:
npx cap open ios      # Archive for App Store / TestFlight (iPhone + iPad Universal)
npx cap open android  # Build AAB/APK for Google Play (Phone + Tablet)
```

- **Universal Links & App Links:** Update your Apple Team ID in `apps/mobile/deep-links/apple-app-site-association` and your Play signing SHA-256 fingerprint in `apps/mobile/deep-links/assetlinks.json`, then host them under `https://wooplio.app/.well-known/`.

---

## 2. Android TV & Amazon Fire TV — `apps/android-tv/`

**Prerequisites:** Android Studio (Hedgehog+) or JDK 17 + Android SDK 34.

```bash
cd apps/android-tv

# Build Android TV / Google TV APK (Play Store)
./gradlew assembleAndroidTvRelease

# Build Amazon Fire TV APK (Amazon Appstore)
./gradlew assembleFireTvRelease

# Sideload directly to a connected TV via ADB
adb connect <TV_IP>:5555
adb install -r app/build/outputs/apk/androidTv/debug/app-androidTv-debug.apk
```

- Supports `LEANBACK_LAUNCHER`, `FLAG_KEEP_SCREEN_ON`, automatic media playback without gesture, and full D-Pad (`DPAD_LEFT`, `DPAD_RIGHT`, `DPAD_CENTER`, `BACK`, `MEDIA_PLAY_PAUSE`) keyboard event forwarding to the Wooplio TV stage.

---

## 3. Apple TV (tvOS 17+) — `apps/apple-tv/`

**Prerequisites:** macOS with Xcode 15+ and [XcodeGen](https://github.com/yonaskolb/XcodeGen) (`brew install xcodegen`).

```bash
cd apps/apple-tv
xcodegen generate
open WooplioTV.xcodeproj
```

- Select an **Apple TV (tvOS 17+)** simulator or physical Apple TV, set your Development Team in Signing & Capabilities, and press **Run (`Cmd+R`)** or **Product → Archive** for App Store Connect.
- Connects natively over `URLSessionWebSocketTask` to `wss://wooplio.com/ws`, renders live CoreImage QR codes pointing to `https://wooplio.app/play?room=<CODE>`, and supports Siri Remote focus navigation.

---

## 4. Roku TV — `apps/roku-tv/`

**Prerequisites:** A Roku device in **Developer Mode** (`Home ×3, Up ×2, Right, Left, Right, Left, Right`) and `zip`.

```bash
cd apps/roku-tv
./package.sh
# Produces apps/roku-tv/wooplio-roku.zip
```

- **Sideload to Roku:** Open `http://<ROKU_IP>` in your browser, log in as `rokudev`, upload `wooplio-roku.zip`, and click **Install**.
- **Roku Channel Store:** Add your HD/FHD poster & splash PNGs under `apps/roku-tv/images/`, uncomment the icon lines in `apps/roku-tv/manifest`, re-run `./package.sh`, and package via Roku Developer Portal.
- Uses the live **Wooplio TV HTTP Room Bridge** on `https://wooplio.com`:
  - `POST /api/tv/rooms` — creates a live room and returns `{ code, tvToken, joinUrl, state }`
  - `GET /api/tv/rooms/:code/state` — polls live room state (1.2s interval)
  - `POST /api/tv/rooms/:code/action` — authenticated with `x-tv-token` header; shares the exact same in-memory room with WebSocket phones at `https://wooplio.app/play`.

---

## Cloud Run Deployment Note

`apps/` is excluded from Cloud Run source uploads via `.gcloudignore`, keeping the production Node.js container fast and minimal while housing all 6 native platform targets cleanly in this monorepo.
