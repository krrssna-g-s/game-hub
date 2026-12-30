# Wooplio — Apple App Store Submission Guide (iOS, iPadOS & Apple TV tvOS)

All required Apple icons, layered 3D tvOS `.imagestack` assets, Top Shelf Wide banners, and live legal/support URLs are pre-generated and wired into this repository.

---

## 1. Live URLs Required in App Store Connect

| Field | URL |
| :--- | :--- |
| **Privacy Policy URL** | `https://wooplio.com/privacy` |
| **Support URL** | `https://wooplio.com/support` |
| **Marketing URL** | `https://wooplio.com` |
| **Terms of Use (Optional)** | `https://wooplio.com/terms` |
| **Universal Links (`AASA`)** | `https://wooplio.app/.well-known/apple-app-site-association` |

> **Tip:** Once you have your 10-character **Apple Team ID** (from https://developer.apple.com/account → Membership Details), set `APPLE_TEAM_ID=<YOUR_TEAM_ID>` on Cloud Run so `apple-app-site-association` serves your exact Team ID.

---

## 2. Create the 2 App Records in App Store Connect

Go to **https://appstoreconnect.apple.com → Apps → `+` → New App**:

1. **Wooplio TV (Apple TV — tvOS)**
   - **Platform:** `tvOS`
   - **Name:** `Wooplio TV`
   - **Bundle ID:** `com.wooplio.tv` (register first in Developer Portal → Identifiers)
   - **SKU:** `wooplio-tv-001`
   - **Primary Category:** Games → Family (Secondary: Trivia)
   - **Age Rating:** `4+` (All answers "None")

2. **Wooplio (iPhone & iPad — iOS / iPadOS)**
   - **Platform:** `iOS`
   - **Name:** `Wooplio — Party Controller` (or `Wooplio`)
   - **Bundle ID:** `com.wooplio.app` (register first in Developer Portal → Identifiers, enable **Associated Domains** capability)
   - **SKU:** `wooplio-ios-001`
   - **Primary Category:** Games → Family (Secondary: Trivia)
   - **Age Rating:** `4+` (All answers "None")

---

## 3. Build & Upload Apple TV (`com.wooplio.tv`) on macOS

All layered 3D App Icons (`400×240` + `1280×768`) and Top Shelf banners (`1920×720`, `2320×720`, `3840×1440`, `4640×1440`) are already generated inside `apps/apple-tv/Resources/Assets.xcassets/` and wired into `apps/apple-tv/project.yml` (with `ITSAppUsesNonExemptEncryption = NO`).

```bash
# On your Mac (Xcode 15+):
brew install xcodegen
cd apps/apple-tv
xcodegen generate
open WooplioTV.xcodeproj
```

In Xcode:
1. Select the **WooplioTV** target → **Signing & Capabilities** → check **Automatically manage signing** → select your **Apple Developer Team**.
2. Set destination to **Any tvOS Device (arm64)**.
3. Click **Product → Archive** → **Distribute App → App Store Connect → Upload**.
4. In App Store Connect, test via **TestFlight** on your Apple TV (or tvOS Simulator for 1920×1080 screenshots: `Cmd+S`).

---

## 4. Build & Upload iPhone & iPad (`com.wooplio.app`) on macOS

The `1024×1024` RGB App Icon (`apps/mobile/ios-assets/AppIcon.appiconset/`) and `2732×2732` splash screen (`apps/mobile/assets/splash.png`) are ready.

```bash
# On your Mac (Node 22+, Xcode 15+, CocoaPods):
cd apps/mobile
npm install
npx cap add ios
npx cap sync ios

# Copy the pre-generated Apple-compliant AppIcon into the Xcode project:
cp -R ios-assets/AppIcon.appiconset ios/App/App/Assets.xcassets/

npx cap open ios
```

In Xcode:
1. Select **App** target → **Signing & Capabilities** → select your **Apple Developer Team**.
2. Add capability **Associated Domains** → add `applinks:wooplio.app`.
3. In **Info** tab, add `ITSAppUsesNonExemptEncryption` (Boolean) = `NO` (standard HTTPS/WSS only).
4. Set destination to **Any iOS Device (arm64)** → **Product → Archive** → **Distribute App → App Store Connect → Upload**.

---

## 5. Copy-Paste App Store Connect Metadata

### Subtitle (max 30 chars)
- **Apple TV:** `Smart TV Party Game Hub`
- **iOS / iPadOS:** `Smart TV Game Controller`

### Promotional Text (max 170 chars)
`Turn your living room TV into an instant multiplayer game show! Scan the QR code with any phone to play Icon Puzzles, Word Scrambles, 90-Ball Bingo, Trivia & Buzzers.`

### Description
```
Wooplio turns your living room Smart TV into a fast-paced, family-friendly multiplayer party hub—no extra gamepads or accounts required!

HOW IT WORKS
1. Launch Wooplio TV on your Apple TV (or any Smart TV).
2. Friends and family scan the on-screen QR code using the Wooplio app on iPhone or iPad (or any mobile browser).
3. Pick a nickname, choose your age group (Kids, Teens, or Adults), and jump straight into 10+ party games!

GAMES INCLUDED
• Icon & Picture Puzzles — Guess Hollywood, Bollywood, Telugu, Tamil, Disney, and Pop-Culture hits from vector icon clues and visual reveals.
• Word Scrambles — Race the room to unscramble themed clues with on-demand hints.
• 90-Ball Bingo & Housie — Interactive 1–3 ticket phone boards with 6 live prize claims (Early 5, Corners, Top/Middle/Bottom Line, Full House).
• Age-Adaptive GK & Math Sprint — Kids automatically get kid-friendly variants while adults tackle tougher questions in the same round!
• Universal 3D Phone Buzzer — Millisecond-accurate arbitration with custom buzzer sounds.
• Memory Pattern Clash, Word Rush 45s, Vault Breakers Co-op, Reflex Duel, and Treasure Hunt Prep!

BUILT FOR EVERY LIVING ROOM
• Zero sign-up required to join a room.
• Fresh AI-powered puzzles with automatic anti-repeat tracking.
• Works seamlessly across iPhone, iPad, and Apple TV.
```

### Keywords (max 100 chars)
`party games,tv game,trivia,bingo,housie,buzzer,word scramble,family games,multiplayer,quiz`

### App Privacy (App Store Connect → App Privacy)
- **Do you or your third-party partners collect data from this app?**
  - Select **No, we do not collect data from this app** (all player nicknames/scores are transient in-memory room state deleted when the room ends, and no analytics/tracking SDKs are included).

### App Review Notes (Important for Fast First-Try Approval!)
```
Wooplio is a two-screen Smart TV + Mobile companion party game:
1. Open Wooplio TV (or visit https://wooplio.com in any browser) to see a live room code (e.g. PLAY-1234) and QR code.
2. Open the Wooplio iOS/iPadOS app, enter that room code, pick any nickname, and tap Join Room — no account or login is required.
3. From the TV (or via Mobile Host Remote), start any game (Icon Puzzles, Word Scrambles, 90-Ball Bingo, GK & Math, Universal Buzzer) to test live real-time WebSocket synchronization, haptic feedback, and audio.
```
