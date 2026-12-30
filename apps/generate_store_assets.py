#!/usr/bin/env python3
"""
Generate all Apple App Store (iOS, iPadOS, Apple TV tvOS), Google Play,
Android TV, Amazon Fire TV, and Roku Channel Store image assets from
public/images/wooplio_logo.jpg.
"""

import json
import math
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
LOGO_SRC = ROOT / "public" / "images" / "wooplio_logo.jpg"
APPS_DIR = ROOT / "apps"

FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

# Wooplio Nordic Coral Dark palette
BG_DARK = (17, 22, 29)
BG_DEEP = (13, 17, 23)
CORAL = (232, 108, 79)
MINT = (138, 219, 183)
CREAM = (247, 245, 242)
MUTED = (168, 180, 194)


def load_font(path: str, size: int) -> ImageFont.FreeTypeFont:
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.load_default()


def extract_emblem(src_path: Path) -> Image.Image:
    """
    Crop the dark interior of wooplio_logo.jpg (removing the silver bezel)
    and key out the dark slate background into a clean RGBA cutout.
    """
    raw = Image.open(src_path).convert("RGB")
    w, h = raw.size
    # Interior dark area sits cleanly inside ~13.5% margin
    m = int(w * 0.145)
    interior = raw.crop((m, m, w - m, h - m))

    # Sample corner background color from interior
    bg_samples = [
        interior.getpixel((4, 4)),
        interior.getpixel((interior.width - 5, 4)),
        interior.getpixel((4, interior.height - 5)),
        interior.getpixel((interior.width - 5, interior.height - 5)),
    ]
    bg_r = sum(c[0] for c in bg_samples) / 4.0
    bg_g = sum(c[1] for c in bg_samples) / 4.0
    bg_b = sum(c[2] for c in bg_samples) / 4.0

    rgba = interior.convert("RGBA")
    px = rgba.load()
    iw, ih = rgba.size

    # Smooth distance-based keying so coral/mint/shadow stay crisp
    low_t = 18.0
    high_t = 52.0
    for y in range(ih):
        for x in range(iw):
            r, g, b, _ = px[x, y]
            dist = math.sqrt((r - bg_r) ** 2 + (g - bg_g) ** 2 + (b - bg_b) ** 2)
            if dist <= low_t:
                a = 0
            elif dist >= high_t:
                a = 255
            else:
                a = int(255 * ((dist - low_t) / (high_t - low_t)))
            px[x, y] = (r, g, b, a)

    # Trim transparent border tightly
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    return rgba


def make_cosmic_backdrop(width: int, height: int) -> Image.Image:
    """Create a rich full-bleed Nordic Coral Dark gradient with soft coral & mint glow."""
    img = Image.new("RGB", (width, height), BG_DEEP)
    draw = ImageDraw.Draw(img)

    # Subtle vertical gradient
    for y in range(height):
        t = y / max(1, height - 1)
        r = int(BG_DARK[0] * (1 - t) + BG_DEEP[0] * t)
        g = int(BG_DARK[1] * (1 - t) + BG_DEEP[1] * t)
        b = int(BG_DARK[2] * (1 - t) + BG_DEEP[2] * t)
        draw.line([(0, y), (width, y)], fill=(r, g, b))

    # Soft ambient glows (composited cleanly)
    glow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    rad = int(min(width, height) * 0.55)
    gdraw.ellipse(
        [int(width * 0.12) - rad, int(height * 0.15) - rad, int(width * 0.12) + rad, int(height * 0.15) + rad],
        fill=(CORAL[0], CORAL[1], CORAL[2], 42),
    )
    gdraw.ellipse(
        [int(width * 0.88) - rad, int(height * 0.85) - rad, int(width * 0.88) + rad, int(height * 0.85) + rad],
        fill=(MINT[0], MINT[1], MINT[2], 34),
    )
    glow = glow.filter(ImageFilter.GaussianBlur(radius=max(12, int(min(width, height) * 0.18))))
    combined = Image.alpha_composite(img.convert("RGBA"), glow)
    return combined.convert("RGB")


def paste_emblem_centered(canvas: Image.Image, emblem: Image.Image, max_w: int, max_h: int, cx: int, cy: int) -> Image.Image:
    ew, eh = emblem.size
    scale = min(max_w / ew, max_h / eh)
    nw = max(1, int(ew * scale))
    nh = max(1, int(eh * scale))
    resized = emblem.resize((nw, nh), Image.Resampling.LANCZOS)

    # Soft drop shadow
    shadow = Image.new("RGBA", (nw + 40, nh + 40), (0, 0, 0, 0))
    alpha = resized.getchannel("A")
    shadow_layer = Image.new("RGBA", (nw, nh), (0, 0, 0, 110))
    shadow.paste(shadow_layer, (20, 20), alpha)
    shadow = shadow.filter(ImageFilter.GaussianBlur(radius=max(4, int(nw * 0.03))))

    base = canvas.convert("RGBA")
    base.alpha_composite(shadow, (cx - nw // 2 - 20, cy - nh // 2 - 12))
    base.alpha_composite(resized, (cx - nw // 2, cy - nh // 2))
    return base


def make_square_icon(size: int, emblem: Image.Image) -> Image.Image:
    """Full-bleed RGB square icon (NO alpha channel, NO baked-in rounded corners)."""
    bg = make_cosmic_backdrop(size, size)
    composed = paste_emblem_centered(bg, emblem, int(size * 0.72), int(size * 0.72), size // 2, size // 2)
    return composed.convert("RGB")


def make_banner(width: int, height: int, emblem: Image.Image, title: str = "WOOPLIO", subtitle: str = "SMART TV PARTY HUB", compact: bool = False) -> Image.Image:
    """Horizontal hero banner for Apple TV Top Shelf, Google Play Feature Graphic, Android TV, Fire TV, Roku."""
    bg = make_cosmic_backdrop(width, height)
    if compact:
        # Compact layout (e.g., 320x180 TV banner or 246x140 Roku SD)
        emblem_w = int(height * 0.62)
        cx = int(width * 0.25)
        cy = height // 2
        composed = paste_emblem_centered(bg, emblem, emblem_w, emblem_w, cx, cy)
        draw = ImageDraw.Draw(composed)
        title_font = load_font(FONT_BOLD, max(16, int(height * 0.23)))
        sub_font = load_font(FONT_REG, max(9, int(height * 0.085)))
        tx = int(width * 0.46)
        draw.text((tx, int(height * 0.30)), title, font=title_font, fill=CREAM)
        draw.text((tx, int(height * 0.60)), subtitle, font=sub_font, fill=MINT)
        return composed.convert("RGB")

    # Wide cinematic banner layout
    emblem_h = int(height * 0.56)
    cx = int(width * 0.24)
    cy = height // 2
    composed = paste_emblem_centered(bg, emblem, emblem_h, emblem_h, cx, cy)
    draw = ImageDraw.Draw(composed)

    title_size = max(28, int(height * 0.19))
    sub_size = max(14, int(height * 0.062))
    pill_size = max(12, int(height * 0.044))
    title_font = load_font(FONT_BOLD, title_size)
    sub_font = load_font(FONT_BOLD, sub_size)
    pill_font = load_font(FONT_REG, pill_size)

    tx = int(width * 0.39)
    draw.text((tx, int(height * 0.25)), title, font=title_font, fill=CREAM)
    draw.text((tx, int(height * 0.50)), subtitle, font=sub_font, fill=MINT)
    draw.text(
        (tx, int(height * 0.63)),
        "Icon Puzzles  •  Word Scrambles  •  90-Ball Bingo  •  GK & Math  •  Phone Buzzers",
        font=pill_font,
        fill=MUTED,
    )
    return composed.convert("RGB")


def make_tvos_imagestack_layers(width: int, height: int, emblem: Image.Image):
    """Return (back_rgb, middle_rgba, front_rgba) for Apple TV 3D parallax .imagestack."""
    # Back: opaque RGB cosmic backdrop
    back = make_cosmic_backdrop(width, height)

    # Middle: subtle translucent coral/mint ring accent
    middle = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    mdraw = ImageDraw.Draw(middle)
    r = int(min(width, height) * 0.39)
    cx, cy = width // 2, height // 2
    stroke = max(2, int(min(width, height) * 0.012))
    mdraw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(CORAL[0], CORAL[1], CORAL[2], 70), width=stroke)
    r2 = int(r * 1.15)
    mdraw.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], outline=(MINT[0], MINT[1], MINT[2], 45), width=max(1, stroke // 2))

    # Front: crisp Wooplio emblem floating on transparent layer
    front = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    ew, eh = emblem.size
    scale = min((width * 0.56) / ew, (height * 0.68) / eh)
    nw, nh = max(1, int(ew * scale)), max(1, int(eh * scale))
    resized = emblem.resize((nw, nh), Image.Resampling.LANCZOS)
    front.alpha_composite(resized, (cx - nw // 2, cy - nh // 2))
    return back, middle, front


def write_json(path: Path, data: dict):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def save_png(img: Image.Image, path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, format="PNG", optimize=True)


def write_imagestack(stack_dir: Path, width: int, height: int, emblem: Image.Image):
    back, middle, front = make_tvos_imagestack_layers(width, height, emblem)
    layers = [
        ("Back", back, "back.png"),
        ("Middle", middle, "middle.png"),
        ("Front", front, "front.png"),
    ]
    write_json(
        stack_dir / "Contents.json",
        {
            "info": {"author": "xcode", "version": 1},
            "layers": [{"filename": f"{name}.imagestacklayer"} for name, _, _ in layers],
        },
    )
    for name, img, fname in layers:
        layer_dir = stack_dir / f"{name}.imagestacklayer"
        write_json(layer_dir / "Contents.json", {"info": {"author": "xcode", "version": 1}})
        imgset_dir = layer_dir / "Content.imageset"
        save_png(img, imgset_dir / fname)
        write_json(
            imgset_dir / "Contents.json",
            {
                "images": [{"filename": fname, "idiom": "tv", "scale": "1x"}],
                "info": {"author": "xcode", "version": 1},
            },
        )


def main():
    if not LOGO_SRC.exists():
        raise FileNotFoundError(f"Missing source logo: {LOGO_SRC}")

    emblem = extract_emblem(LOGO_SRC)
    print(f"Extracted clean emblem: {emblem.size} ({emblem.mode})")

    # ------------------------------------------------------------
    # 1. Apple iOS / iPadOS + Capacitor Mobile Assets (apps/mobile/)
    # ------------------------------------------------------------
    mob_assets = APPS_DIR / "mobile" / "assets"
    icon_1024 = make_square_icon(1024, emblem)
    save_png(icon_1024, mob_assets / "icon-only.png")
    save_png(make_cosmic_backdrop(1024, 1024), mob_assets / "icon-background.png")

    fg = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    ew, eh = emblem.size
    sc = min(640 / ew, 640 / eh)
    fg_emb = emblem.resize((int(ew * sc), int(eh * sc)), Image.Resampling.LANCZOS)
    fg.alpha_composite(fg_emb, ((1024 - fg_emb.width) // 2, (1024 - fg_emb.height) // 2))
    save_png(fg, mob_assets / "icon-foreground.png")

    # 2732x2732 Splash screen
    splash = make_cosmic_backdrop(2732, 2732)
    splash_comp = paste_emblem_centered(splash, emblem, 720, 720, 1366, 1220)
    sdraw = ImageDraw.Draw(splash_comp)
    tf = load_font(FONT_BOLD, 148)
    sf = load_font(FONT_BOLD, 48)
    tb = sdraw.textbbox((0, 0), "WOOPLIO", font=tf)
    sb = sdraw.textbbox((0, 0), "SMART TV PARTY HUB", font=sf)
    sdraw.text(((2732 - (tb[2] - tb[0])) // 2, 1620), "WOOPLIO", font=tf, fill=CREAM)
    sdraw.text(((2732 - (sb[2] - sb[0])) // 2, 1805), "SMART TV PARTY HUB", font=sf, fill=MINT)
    save_png(splash_comp.convert("RGB"), mob_assets / "splash.png")

    # Ready-to-drop Xcode 15+ Universal iOS/iPadOS AppIcon.appiconset
    ios_iconset = APPS_DIR / "mobile" / "ios-assets" / "AppIcon.appiconset"
    save_png(icon_1024, ios_iconset / "AppIcon-1024.png")
    write_json(
        ios_iconset / "Contents.json",
        {
            "images": [
                {
                    "filename": "AppIcon-1024.png",
                    "idiom": "universal",
                    "platform": "ios",
                    "size": "1024x1024",
                }
            ],
            "info": {"author": "xcode", "version": 1},
        },
    )

    # ------------------------------------------------------------
    # 2. Apple TV (tvOS 17+) Assets.xcassets (apps/apple-tv/Resources/)
    # ------------------------------------------------------------
    tv_xcassets = APPS_DIR / "apple-tv" / "Resources" / "Assets.xcassets"
    write_json(tv_xcassets / "Contents.json", {"info": {"author": "xcode", "version": 1}})

    brand_dir = tv_xcassets / "App Icon & Top Shelf Image.brandassets"
    write_json(
        brand_dir / "Contents.json",
        {
            "assets": [
                {
                    "filename": "App Icon - App Store.imagestack",
                    "idiom": "tv",
                    "role": "primary-app-icon",
                    "size": "1280x768",
                },
                {
                    "filename": "App Icon.imagestack",
                    "idiom": "tv",
                    "role": "primary-app-icon",
                    "size": "400x240",
                },
                {
                    "filename": "Top Shelf Image.imageset",
                    "idiom": "tv",
                    "role": "top-shelf-image",
                    "size": "1920x720",
                },
                {
                    "filename": "Top Shelf Image Wide.imageset",
                    "idiom": "tv",
                    "role": "top-shelf-image-wide",
                    "size": "2320x720",
                },
            ],
            "info": {"author": "xcode", "version": 1},
        },
    )

    write_imagestack(brand_dir / "App Icon.imagestack", 400, 240, emblem)
    write_imagestack(brand_dir / "App Icon - App Store.imagestack", 1280, 768, emblem)

    # Top Shelf Image (1920x720 1x + 3840x1440 2x)
    ts_dir = brand_dir / "Top Shelf Image.imageset"
    save_png(make_banner(1920, 720, emblem), ts_dir / "top-shelf-1x.png")
    save_png(make_banner(3840, 1440, emblem), ts_dir / "top-shelf-2x.png")
    write_json(
        ts_dir / "Contents.json",
        {
            "images": [
                {"filename": "top-shelf-1x.png", "idiom": "tv", "scale": "1x"},
                {"filename": "top-shelf-2x.png", "idiom": "tv", "scale": "2x"},
            ],
            "info": {"author": "xcode", "version": 1},
        },
    )

    # Top Shelf Image Wide (2320x720 1x + 4640x1440 2x)
    tsw_dir = brand_dir / "Top Shelf Image Wide.imageset"
    save_png(make_banner(2320, 720, emblem), tsw_dir / "top-shelf-wide-1x.png")
    save_png(make_banner(4640, 1440, emblem), tsw_dir / "top-shelf-wide-2x.png")
    write_json(
        tsw_dir / "Contents.json",
        {
            "images": [
                {"filename": "top-shelf-wide-1x.png", "idiom": "tv", "scale": "1x"},
                {"filename": "top-shelf-wide-2x.png", "idiom": "tv", "scale": "2x"},
            ],
            "info": {"author": "xcode", "version": 1},
        },
    )

    # ------------------------------------------------------------
    # 3. Google Play, Android TV, Amazon Fire TV & Roku Assets
    # ------------------------------------------------------------
    store = APPS_DIR / "store-assets"
    save_png(icon_1024, store / "apple" / "ios-app-store-icon-1024.png")
    save_png(make_square_icon(512, emblem), store / "google-play" / "icon-512.png")
    save_png(make_banner(1024, 500, emblem), store / "google-play" / "feature-graphic-1024x500.png")

    tv_banner_320 = make_banner(320, 180, emblem, compact=True)
    save_png(tv_banner_320, store / "android-tv" / "tv-banner-320x180.png")
    save_png(tv_banner_320, APPS_DIR / "android-tv" / "app" / "src" / "main" / "res" / "drawable" / "tv_banner.png")

    save_png(make_banner(1280, 720, emblem), store / "fire-tv" / "icon-1280x720.png")
    save_png(make_square_icon(512, emblem), store / "fire-tv" / "icon-512.png")

    roku_img = APPS_DIR / "roku-tv" / "images"
    save_png(make_banner(540, 405, emblem, compact=True), roku_img / "channel-poster_fhd.png")
    save_png(make_banner(290, 218, emblem, compact=True), roku_img / "channel-poster_hd.png")
    save_png(make_banner(246, 140, emblem, compact=True), roku_img / "channel-poster_sd.png")
    save_png(make_banner(1920, 1080, emblem), roku_img / "splash_fhd.png")
    save_png(make_banner(1280, 720, emblem), roku_img / "splash_hd.png")

    print("All Apple, Google Play, Android TV, Fire TV, and Roku assets generated successfully!")


if __name__ == "__main__":
    main()
