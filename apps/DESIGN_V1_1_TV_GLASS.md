# Wooplio v1.1 — Apple TV+ Cinema Obsidian & Clear Liquid Glass Design System

**Scope:** Apple TV (tvOS), Android TV, Amazon Fire TV, Roku TV, and Web TV Host  
**Target Viewport:** 16:9 Widescreen Television (1920×1080 reference, scaled cleanly to 4K UHD)  
**Viewing Distance:** 10–12 feet (living-room 10-foot UI ergonomics)  
**Design Philosophy:** **Apple TV+ Cinema Obsidian & Clear Liquid Glass** — strict two-layer visual hierarchy inspired by tvOS 26 and Apple Human Interface Guidelines. Translucent **Clear Liquid Glass** is reserved exclusively for floating navigation and control capsules, while the gameplay stage rests on pure cinema obsidian (`#000000` / `#0A0B0F`), borderless matte charcoal surfaces (`#16181F`), rich photographic artwork, and pure Apple White (`#FFFFFF`) focus elevation.

> **Strict Color Discipline:** ZERO orange, ZERO coral, ZERO green, ZERO mint, and ZERO neon or fluorescent accents anywhere in the interface. Visual richness comes from full-bleed cinematic photography, optical glass refraction, typography, and luminous monochrome contrast.

---

## 1. Color System — Cinema Obsidian & Frosted Silver

| Token | Hex / Value | Contrast / Role |
| :--- | :--- | :--- |
| `--bg-cinema` | `#000000` | Pure OLED cinema black for full-bleed hero fade and Cinema Lobby |
| `--bg-obsidian` | `#0A0B0F` | Deep cinema obsidian primary canvas for active game stages |
| `--bg-surface` | `#16181F` | Elevated matte charcoal content surfaces (clue tiles, answer cards) — **no heavy borders** |
| `--bg-surface-recessed` | `#181A20` | Muted graphite recessed cells (uncalled Bingo numbers, inactive slots) |
| `--bg-surface-called` | `#383D4A` | Frosted silver-slate for called Bingo numbers with crisp white numerals |
| `--focus-white` | `#FFFFFF` | Pure Apple White fill for the **single** focused button, answer tile, or active ball |
| `--focus-ink` | `#0A0B0F` | Deep obsidian ink on pure white focused elements (`19.6:1` contrast) |
| `--text-primary` | `#F5F5F7` | Crisp Apple display & body text (`>= 18:1` on `#0A0B0F`) |
| `--text-secondary` | `#9FA6B5` | Cool frosted silver secondary text, subtitles, metadata (`7.8:1` on `#0A0B0F`) |
| `--text-muted` | `#5E6573` | Uncalled numerals, subtle structural hints, letter blanks |
| `--glass-fill` | `rgba(255, 255, 255, 0.10)` | Clear Liquid Glass translucent fill over dark media |
| `--glass-rim` | `rgba(255, 255, 255, 0.22)` | Subtle top/edge Fresnel specular highlight on floating glass capsules |
| `--accent-live` | `#0A84FF` | Restrained Apple System Blue — reserved **exclusively** for a single subtle live indicator dot when needed |

### Atmospheric Cinema Depth (Replacing Colored Glows)
Instead of neon or colored radial washes, Wooplio TV derives ambient depth from:
1. **Full-Bleed Photographic Artwork** on the Lobby hero (fading smoothly through a vertical scrim into `#000000` at the bottom).
2. **Ultra-Subtle Cool Vignettes & Blurred Cinema Stills** (`opacity: 0.08–0.14`, heavily blurred) behind `#0A0B0F` active stages so Clear Liquid Glass capsules have organic luminosity to refract without ever introducing orange, green, or fluorescent tints.

---

## 2. Apple Two-Layer Liquid Glass Discipline

Following Apple's Liquid Glass Human Interface Guidelines (`materials` & `liquid-glass`), the interface is strictly divided into **two non-overlapping layers**:

### Layer 1 — Content Layer (Zero Liquid Glass)
Liquid Glass is **NEVER** applied to content cards, backgrounds, or stacked glass-on-glass:
- Full-bleed cinema hero artwork and bottom horizontal 16:9 **Poster Shelf** cards
- Puzzle clue tiles (`#171921` matte slate), Cast Clue photographic portrait frame, and letter blanks
- 1–90 Bingo Master Board cells (borderless `#181A20` uncalled, `#383D4A` called, `#FFFFFF` current)
- GK & Math question headline and 2×2 elevated matte-slate (`#161820`) answer cards

### Layer 2 — Floating Functional Layer (Clear Liquid Glass Only)
Clear Liquid Glass is applied **sparingly** — ONLY to floating chrome and controls hovering above content:
1. **Floating Top Tab Bar / Stage Top Bar** — tvOS convention (NEVER a left icon sidebar). Holds monochrome labels (`Wooplio`, `Play`, `Leaderboard`, `Treasure`, `Settings`) with a single pure white `#FFFFFF` active pill.
2. **Compact Top-Right QR / Room Capsule** — Floating clear glass pill (`PLAY-7459 · 5 Players`) or compact translucent player score pills (`Maya 420`, `Liam 350`, `Aria 290`).
3. **Floating Bottom Control / Prize Capsule** — Single pill-shaped dock (`Prev`, `Hint`, pure white `Reveal Answer`, `Next` or Bingo prize pills `Early 5` … `Full House`).

#### Color Budget on Glass
- Labels and symbols on glass stay **monochrome white/silver** (`#F5F5F7` / `#9FA6B5`).
- At most **ONE** prominent pure white `#FFFFFF` action pill (with `#0A0B0F` ink) per view (`Play Now`, `Reveal Answer`, focused answer `B. Jupiter`).
- Never tint multiple controls or apply colored borders around glass capsules.

#### Baseline `@ybouane/liquidglass` Optical Preset (Web TV Floating Capsules Only)
```json
{
  "refraction": 0.65,
  "blurAmount": 0.24,
  "chromAberration": 0.03,
  "edgeHighlight": 0.20,
  "specular": 0.14,
  "fresnel": 1.15,
  "cornerRadius": 999,
  "zRadius": 32,
  "opacity": 1.0,
  "saturation": 0.15,
  "tintStrength": 0.0,
  "brightness": 0.04,
  "shadowOpacity": 0.42,
  "shadowSpread": 24,
  "shadowOffsetY": 8,
  "bevelMode": 0
}
```
- **Direct Children Rule:** Only the floating functional capsules carry `data-glass` as direct children of `#tvGlassRoot`; content cards never receive `data-glass`.
- **Accessibility Fallbacks:** Honor `prefers-reduced-transparency` (solid `#1C1F26` opaque capsule with `1px solid rgba(255,255,255,0.18)` rim), `prefers-contrast: more` (higher contrast fills), and `prefers-reduced-motion` (disable refraction morphing and parallax).

---

## 3. tvOS Spatial Layout, Overscan & Apple-Native Typography

### TV-Safe Overscan & Breathing Room (1920×1080 Reference)
- **TV-Safe Outer Margin:** `60pt` (`60px` at 1080p) inset on all four edges (`DISTANCE-06`).
- **Top Navigation:** Floating centered/left-aligned **Top Tab Bar** (`64pt` height) — zero left vertical sidebar, zero hamburger menus.
- **Lobby Poster Shelf:** Single horizontal row of **5 large cinematic 16:9 poster cards** (~`340×192pt` each with `28pt` gap and edge peek) — never a cramped 2×5 grid of small bordered boxes (`DISTANCE-05`, `FOCUS-05`).
- **Spacious Hierarchy:** Generous vertical breathing room between the Top Tab Bar, center stage, and bottom capsule.

### Typography Scale — SF Pro Display / Inter
- **Primary Typeface:** `SF Pro Display` (tvOS native) / `Inter` (Web, Android TV, Fire TV, Roku fallback)
- **Numerals:** Tabular lining numerals (`font-variant-numeric: tabular-nums`) on all scores, timers, room codes, and Bingo numbers
- **Weight Floor:** **Medium (`500`) minimum** — ZERO thin (`100`–`300`) or light strokes that vanish at 10 feet (`DISTANCE-07`)

| Style | Size (1080p) | Weight | Tracking | Usage |
| :--- | :--- | :---: | :---: | :--- |
| Hero Display Title | `72–84pt` | `700` (Bold) | `-0.03em` | Lobby Hero title (`Icon & Picture Puzzles`) |
| Stage Question / Headline | `48–56pt` | `600` (Semibold) | `-0.03em` | GK & Math prompt, revealed movie answer |
| Bingo Active Ball | `112–128pt` | `700` (Bold) | `-0.04em` | Luminous pure-white sphere numeral (`59`) |
| Body / Answer Option | `30–34pt` | `500` (Medium) | `-0.01em` | Subtitle copy, 2×2 answer cards (`>= 29pt` floor) |
| Tab & Action Pill | `24–28pt` | `600` (Semibold) | `-0.01em` | Top Tab Bar items, `Play Now`, `Reveal Answer` |
| Metadata / Score Pill | `22–26pt` | `600` (Semibold) | `0` | `PLAY-7459 · 5 Players`, `Maya 420`, `Last 5 Called` |

---

## 4. Siri Remote & D-Pad Focus Elevation

Focus is communicated with unmistakable Apple TV+ clarity — **never via neon or colored outlines**:
- **Focused Button / Answer Tile / Active Ball:** Transitions to pure **Apple White (`#FFFFFF`)** fill with deep **Obsidian Ink (`#0A0B0F`)** text, `scale(1.05)`, and soft cinematic elevation shadow (`0 24px 48px rgba(0, 0, 0, 0.55)`).
- **Focused Photographic Poster Card:** Smooth `scale(1.08)` lift, subtle parallax tilt responding to Siri Remote touch surface, soft luminous white specular top-edge sheen (`rgba(255, 255, 255, 0.35)`), and deep ambient drop shadow (`0 28px 60px rgba(0, 0, 0, 0.72)`).
- **Motion Curve:** Native tvOS spring `.spring(response: 0.30, dampingFraction: 0.80)` / CSS `cubic-bezier(0.22, 1, 0.36, 1)` (`200ms`). Disabled automatically when Reduce Motion is enabled.
- **Default Focus & Memory:** Every screen initializes with a clear default focused element (`Play Now` on Lobby, `Reveal Answer` on Puzzles, `B` or `A` on Quiz) and preserves focus memory on Menu-back navigation.

---

## 5. Cross-Platform TV Implementation Parity

| Platform | Clear Liquid Glass (Functional Layer Only) | Content Layer & Focus Engine |
| :--- | :--- | :--- |
| **Apple TV (tvOS)** | Native SwiftUI `.glassEffect(.clear, in: .capsule)` (tvOS 26+) with `.ultraThinMaterial` fallback for earlier tvOS | Borderless matte `#16181F` surfaces, `@FocusState`, LSR parallax on 16:9 posters, pure white `#FFFFFF` focused controls |
| **Web TV Host** | `@ybouane/liquidglass` WebGL refraction ONLY on Top Bar, QR Capsule, and Bottom Control Capsule + CSS `backdrop-filter: blur(24px) saturate(135%)` fallback | Solid `#000000` / `#0A0B0F` canvas, `#16181F` matte cards, spatial D-Pad focus (`scale(1.06)` + pure white fill) |
| **Android TV / Fire TV** | CSS `backdrop-filter` / WebGL capsule chrome in TV WebView or Jetpack Compose TV `RenderEffect` blur on floating bars | Compose TV / spatial D-Pad `onFocusChanged` lift + pure white `#FFFFFF` focus surface |
| **Roku TV** | Pre-rendered 9-patch Clear Liquid Glass capsule PNGs with crisp specular top rim | SceneGraph borderless matte cards + `focusBitmapUri` pure white elevation frame |

---

## 6. Flagship Screen Blueprints (v1.1 Cinema Liquid Glass)

1. **Wooplio TV — Cinema Liquid Glass Hub (`01_appletv_lobby.png`):**
   - Full-bleed moody cinema living-room / movie-reel hero artwork fading smoothly into `#000000` at the bottom.
   - Floating Clear Liquid Glass **Top Tab Bar**: `Wooplio`, `Play` (active pure white pill), `Leaderboard`, `Treasure`, `Settings`.
   - Compact top-right Clear Liquid Glass **QR Capsule**: `PLAY-7459 · 5 Players`.
   - Huge crisp SF Pro Display title `Icon & Picture Puzzles` + concise 2-line frosted silver subtitle + ONE pure white `Play Now` pill + ONE clear frosted glass `Packs & AI` pill.
   - Single horizontal bottom **Poster Shelf** of 5 large rich photographic 16:9 game poster cards, with card 1 smoothly lifted in soft white focus elevation.

2. **Wooplio TV — Icon & Picture Puzzles (`02_appletv_icon_puzzles.png`):**
   - Deep obsidian `#0A0B0F` cinema backdrop with ultra-subtle blurred movie-still ambient light.
   - Floating Clear Liquid Glass **Top Bar**: `Wooplio` | `Hollywood Movies · 1 / 10` | `PLAY-7459`.
   - Compact top-right translucent player score pills: `Maya 420`, `Liam 350`, `Aria 290`.
   - Massive uncluttered center stage: crisp photographic `Cast Clue` portrait card + 3 bold elevated matte-slate `#171921` icon clue tiles with clean high-contrast illustrations + subtle letter blanks below.
   - Single floating Clear Liquid Glass **Bottom Control Capsule**: `Prev`, `Hint`, pure white `Reveal Answer` pill, and `Next`.

3. **Wooplio TV — 90-Ball Bingo & Housie (`03_appletv_bingo_housie.png`):**
   - Deep obsidian `#0A0B0F` canvas.
   - Floating Clear Liquid Glass **Top Bar**: `90-Ball Housie · 24 Called` | `PLAY-7459 · 5 Players`.
   - Left tactile luminous pure-white matte/glass sphere showing current ball `59` in bold dark SF Pro Display numerals + clean monochrome `Last 5 Called` pills.
   - Right crisp borderless 1–90 Master Board: uncalled muted graphite `#181A20`, called frosted silver `#383D4A` with white numerals, and current ball `59` highlighted in pure white `#FFFFFF` with dark `#0A0B0F` ink.
   - Bottom floating Clear Liquid Glass **Prize Capsule**: `Early 5`, `4 Corners`, `Top Line`, `Middle Line`, `Bottom Line`, `Full House`.

4. **Wooplio TV — Age-Adaptive GK & Math (`04_appletv_gk_math.png`):**
   - Deep obsidian `#0A0B0F` canvas with ultra-subtle cool atmospheric top vignette.
   - Floating Clear Liquid Glass **Top Bar**: `GK & Math · 4 / 12` | `Kids & Adults Adaptive` | crisp white `14s` countdown pill.
   - Huge centered SF Pro Display question: `Which planet has the largest moon in our Solar System?`
   - Spacious 2×2 elevated matte-slate `#161820` answer cards with 32pt medium white text, where focused card `B. Jupiter` is elevated in pure Apple White `#FFFFFF` with dark `#0A0B0F` text and soft cinema drop shadow.
   - Subtle bottom player readiness pills (`Maya`, `Liam`, `Aria`, `Noah`).
