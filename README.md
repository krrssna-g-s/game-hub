# PartyPulse — Family & Friends Game Hub

A cross-device living-room & remote party game hub where a shared **TV / Big Screen** hosts a session via **QR code**, and **2 to 100 players** join instantly on their phones (zero app install required) as individuals or **mixed-age couch teams**.

## Phase 1A Features Included

- **Zero-Install QR Phone Controller & Mixed-Age Team Onboarding:** Join as an individual or team with **Team Name**, optional member roster, **Multi-Select Age Groups** (`Little Ones <6`, `Kids 6–11`, `Teens 12–17`, `Adults`, `Legends 60+`), Avatar, and synthesized **Custom Buzzer SFX**.
- **Millisecond-Fair Buzzers (NTP Clock Calibration):** Continuous 5-sample NTP-style clock offset (`Δ_client`) + RTT calibration, anti-spoof bounds, configurable 180 ms arbitration window, color-coded buzzer states (Locked / Armed Green / Gold Winner / Red Early-Buzz Penalty), exact `+ms` podium on TV, and **Pass to #2**.
- **Multiplayer Puzzle & Brain Suite (First Cut):**
  - **Guess the Word & Emoji!** — 3-round family challenge (*Emoji Picture Clues*, *Themed Word Scrambles + Hint*, and *Say What You See* Spatial Rebus Typography Renderer) with Kids Hints & millisecond buzz-in.
  - **Memory & Pattern Clash** — Zero-typing glowing grid recall ranked by speed and accuracy.
  - **Word Rush Arena** — 45-second shared letter rack sprint.
  - **Vault Breakers (Asymmetric Co-op)** — Each phone receives a different private clue to crack the 4-digit vault together.
- **Tambola / Housie (90-Ball):** Animated 1–90 caller board, voice callout rhymes, authentic 3×9 15-number phone tickets, Auto-Mark toggle for kids/elders, and server-verified claims (*Early 5, Corners, Top/Mid/Bottom Line, Full House*).
- **Age-Adaptive GK & Math Quiz Show:** Curated verified Regional India, World Geography, History, Civics & Science bank with *"Did You Know?"* cards + 100%-accurate deterministic Math generator with per-player Kids Smart Leveling.
- **Millisecond Reflex Duel:** High-tension WAIT… FAKE-OUT… GO! reaction showdown.
- **AI Treasure & Scavenger Hunt Prep + Live Tracker:** Generates hiding spots, rhyming/emoji/kids clues, printable 3-digit unlock codes, and live TV team progress map.
- **24–48 Hour Advance Scheduled Party Invites:** Persistent invite links (`/invite/:code`) with Pre-Game RSVP Countdown Lobby, SMS / Email share actions, and `.ics` calendar export.
- **6 Seasonal & Festival Themes:** New Year's Eve, Diwali & Indian Festivals, Christmas, Halloween, Valentine's Day, and Thanksgiving.
- **Persistent Family & Friend Clubs:** Save scheduled parties, treasure hunt prep checklists, and family leaderboards securely with Google Sign-In.

## Local Development

```bash
npm install
npm run build
npm start
```

Open `http://localhost:8080` for the TV Host view and scan the QR code (or click **Open Player Phone Tab**) to join on phones.
