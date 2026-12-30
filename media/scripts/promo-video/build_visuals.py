"""Generate scene cards and lower-third overlays for the promo video.

Usage:
    python3 media/scripts/promo-video/build_visuals.py
"""

import math
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from scenes import ARTIFACTS_DIR, HEIGHT, SCENES, SCENES_DIR, WIDTH

W, H = WIDTH, HEIGHT
OUT = SCENES_DIR

FONT_BOLD_CANDIDATES = [
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]
FONT_REG_CANDIDATES = [
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
]

RED = (220, 53, 43)
RED_SOFT = (220, 53, 43, 55)
WHITE = (248, 250, 252)
MUTED = (160, 174, 192)
DARK_BG = (14, 17, 23)
CARD_BG = (24, 29, 40, 235)
CARD_BORDER = (255, 255, 255, 38)


def _find_font(candidates: list[str]) -> str | None:
    for path in candidates:
        if Path(path).exists():
            return path
    return None


FONT_BOLD = _find_font(FONT_BOLD_CANDIDATES)
FONT_REG = _find_font(FONT_REG_CANDIDATES)


def f_bold(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    return ImageFont.truetype(FONT_BOLD, size) if FONT_BOLD else ImageFont.load_default()


def f_reg(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    return ImageFont.truetype(FONT_REG, size) if FONT_REG else ImageFont.load_default()


def make_topo_bg():
    """Create a dark Swiss slate gradient with subtle topographic contour lines."""
    img = Image.new("RGBA", (W, H), DARK_BG + (255,))
    draw = ImageDraw.Draw(img, "RGBA")

    # Subtle vertical gradient
    for y in range(H):
        t = y / H
        r = int(12 + 10 * t)
        g = int(15 + 12 * t)
        b = int(21 + 18 * t)
        draw.line([(0, y), (W, y)], fill=(r, g, b, 255))

    # Subtle red radial glow top-right & soft blue glow bottom-left
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for rad in range(380, 0, -15):
        a = int(14 * (1 - rad / 380))
        gd.ellipse([W - 220 - rad, -80 - rad, W - 220 + rad, -80 + rad], fill=(220, 53, 43, a))
        gd.ellipse([180 - rad, H + 40 - rad, 180 + rad, H + 40 + rad], fill=(56, 130, 200, int(a * 0.7)))
    img = Image.alpha_composite(img, glow)

    # Procedural topo contours on separate alpha layer so alpha blends cleanly
    contours = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(contours)
    for k in range(11):
        pts = []
        base_y = 60 + k * 64
        for x in range(0, W + 20, 16):
            y = base_y + 28 * math.sin(x * 0.0055 + k * 0.7) + 14 * math.cos(x * 0.011 - k * 0.4)
            pts.append((x, y))
        alpha = 22 if k % 3 == 0 else 10
        cd.line(pts, fill=(255, 255, 255, alpha), width=1)
    img = Image.alpha_composite(img, contours)

    return img


def alpha_layer(img, fn):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    fn(d)
    return Image.alpha_composite(img, layer)


def draw_badge(draw, x, y, text, color=RED):
    font = f_bold(15)
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    pad_x, pad_y = 14, 7
    draw.rounded_rectangle(
        [x, y, x + tw + pad_x * 2, y + th + pad_y * 2],
        radius=16,
        fill=(color[0], color[1], color[2], 42),
        outline=(color[0], color[1], color[2], 165),
        width=1,
    )
    draw.text((x + pad_x, y + pad_y - 1), text, font=font, fill=(255, 195, 190))


def draw_dashed_line(draw, p1, p2, color, width=3, dash=12, gap=8):
    dx, dy = p2[0] - p1[0], p2[1] - p1[1]
    dist = math.hypot(dx, dy)
    if dist == 0:
        return
    ux, uy = dx / dist, dy / dist
    pos = 0
    while pos < dist:
        end = min(pos + dash, dist)
        x1, y1 = p1[0] + ux * pos, p1[1] + uy * pos
        x2, y2 = p1[0] + ux * end, p1[1] + uy * end
        draw.line([(x1, y1), (x2, y2)], fill=color, width=width)
        pos += dash + gap


def draw_brand_corner(draw):
    draw.text((52, 38), "Walter", font=f_bold(24), fill=WHITE)
    draw.text((129, 31), "+", font=f_bold(22), fill=RED)


def build_scene1_pain():
    img = make_topo_bg()
    img = alpha_layer(img, lambda d: (draw_brand_corner(d), draw_badge(d, 52, 92, "THE PROBLEM")))

    d = ImageDraw.Draw(img)
    d.text((52, 138), "Still juggling four apps", font=f_bold(52), fill=WHITE)
    d.text((52, 198), "for one Swiss hike?", font=f_bold(52), fill=RED)

    # Four scattered cards with crisscrossing dashed connectors
    cards = [
        (76, 300, "swisstopo", "Maps & altitude", (215, 38, 30), "MAP"),
        (376, 405, "MeteoSchweiz", "Weather & radar", (45, 130, 215), "MET"),
        (676, 290, "SchweizMobil", "Trails & stages", (40, 155, 78), "TRL"),
        (940, 460, "SBB Mobile", "Trains & buses", (220, 40, 40), "SBB"),
    ]
    cw, ch = 268, 128

    # Dashed tangle lines between cards on translucent layer
    def _lines(ld):
        centers = [(x + cw // 2, y + ch // 2) for (x, y, *_rest) in cards]
        for i in range(len(centers)):
            for j in range(i + 1, len(centers)):
                draw_dashed_line(ld, centers[i], centers[j], (220, 53, 43, 95), width=2, dash=10, gap=8)
    img = alpha_layer(img, _lines)

    # Draw cards on translucent layer
    def _cards(cd):
        for x, y, title, sub, col, tag in cards:
            cd.rounded_rectangle([x + 6, y + 8, x + cw + 6, y + ch + 8], radius=18, fill=(0, 0, 0, 115))
            cd.rounded_rectangle([x, y, x + cw, y + ch], radius=18, fill=CARD_BG, outline=CARD_BORDER, width=2)
            cd.rounded_rectangle([x + 20, y + 32, x + 82, y + 94], radius=14, fill=(col[0], col[1], col[2], 240))
            tb = cd.textbbox((0, 0), tag, font=f_bold(17))
            tw, th = tb[2] - tb[0], tb[3] - tb[1]
            cd.text((x + 51 - tw / 2, y + 63 - th / 2 - 2), tag, font=f_bold(17), fill=WHITE)
            cd.text((x + 98, y + 36), title, font=f_bold(22), fill=WHITE)
            cd.text((x + 98, y + 68), sub, font=f_reg(16), fill=MUTED)
        # Bottom pill
        cd.rounded_rectangle([52, 616, 480, 668], radius=26, fill=(255, 255, 255, 22), outline=(255, 255, 255, 55), width=1)
        cd.text((78, 630), "Switch  ·  Copy  ·  Guess  ·  Repeat", font=f_bold(21), fill=(226, 232, 240))
    img = alpha_layer(img, _cards)

    img.convert("RGB").save(OUT / "scene1_pain.png")


def build_scene2_missing():
    img = make_topo_bg()
    img = alpha_layer(img, lambda d: (draw_brand_corner(d), draw_badge(d, 52, 92, "WHAT'S MISSING")))

    d = ImageDraw.Draw(img)
    d.text((52, 138), "Common hiking apps still", font=f_bold(48), fill=WHITE)
    d.text((52, 194), "leave you guessing.", font=f_bold(48), fill=MUTED)

    items = [
        ("No 3D terrain", "Flat maps hide steep ridges, exposure, and real mountain views."),
        ("No fog or cloud layers", "You won't know if the valley is trapped under fog until you arrive."),
        ("No route flyover", "No way to preview your hike along the ridge before stepping out."),
    ]
    def _rows(cd):
        y = 290
        for title, desc in items:
            cd.rounded_rectangle([52, y, W - 52, y + 104], radius=20, fill=CARD_BG, outline=(220, 53, 43, 100), width=2)
            cx, cy, r = 108, y + 52, 26
            cd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(220, 53, 43, 48), outline=RED, width=3)
            cd.line([(cx - 10, cy - 10), (cx + 10, cy + 10)], fill=WHITE, width=4)
            cd.line([(cx + 10, cy - 10), (cx - 10, cy + 10)], fill=WHITE, width=4)
            cd.text((158, y + 20), title, font=f_bold(29), fill=WHITE)
            cd.text((158, y + 58), desc, font=f_reg(20), fill=MUTED)
            y += 126
    img = alpha_layer(img, _rows)

    img.convert("RGB").save(OUT / "scene2_missing.png")


def build_scene3_intro_bg():
    img = make_topo_bg()
    d = ImageDraw.Draw(img, "RGBA")

    # Center text below where animated logo.gif will sit
    t1 = "Everything for your Swiss hike."
    t2 = "In one fast, free map."
    b1 = d.textbbox((0, 0), t1, font=f_bold(44))
    b2 = d.textbbox((0, 0), t2, font=f_reg(30))
    d.text(((W - (b1[2] - b1[0])) / 2, 412), t1, font=f_bold(44), fill=WHITE)
    d.text(((W - (b2[2] - b2[0])) / 2, 474), t2, font=f_reg(30), fill=MUTED)

    # Red pill URL
    pill_w, pill_h = 260, 56
    px = (W - pill_w) / 2
    py = 548
    d.rounded_rectangle([px, py, px + pill_w, py + pill_h], radius=28, fill=RED)
    ut = "heywalter.ch"
    ub = d.textbbox((0, 0), ut, font=f_bold(24))
    d.text(((W - (ub[2] - ub[0])) / 2, py + 14), ut, font=f_bold(24), fill=WHITE)

    img.convert("RGB").save(OUT / "scene3_intro_bg.png")


def build_lower_third(filename, kicker, title, subtitle):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, "RGBA")

    # Subtle bottom gradient vignette for legibility
    for y in range(H - 220, H):
        t = (y - (H - 220)) / 220
        d.line([(0, y), (W, y)], fill=(10, 13, 18, int(190 * (t ** 1.4))))

    # Glass pill card bottom-left
    x, y, cw, ch = 48, H - 156, 700, 112
    d.rounded_rectangle([x, y, x + cw, y + ch], radius=20, fill=(14, 17, 23, 215), outline=(255, 255, 255, 48), width=2)
    # Left Swiss red bar
    d.rounded_rectangle([x + 18, y + 22, x + 25, y + ch - 22], radius=4, fill=RED)

    d.text((x + 42, y + 16), kicker, font=f_bold(15), fill=(255, 120, 110))
    d.text((x + 42, y + 39), title, font=f_bold(30), fill=WHITE)
    d.text((x + 42, y + 76), subtitle, font=f_reg(18), fill=(215, 222, 232))

    # Top-right mini brand pill
    d.rounded_rectangle([W - 188, 28, W - 36, 72], radius=22, fill=(14, 17, 23, 200), outline=(255, 255, 255, 40), width=1)
    d.text((W - 160, 38), "Walter", font=f_bold(20), fill=WHITE)
    d.text((W - 96, 33), "+", font=f_bold(18), fill=RED)

    img.save(OUT / filename)


def build_scene7_features():
    # Extract a crisp frame from media/artifacts/walter.mp4 showing drawing a hike (around 34s)
    inset_path = OUT / "_draw_frame.png"
    video = ARTIFACTS_DIR / "walter.mp4"
    if not video.exists():
        raise FileNotFoundError(f"Missing required input video: {video}")
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-ss", "34.5", "-i", str(video),
            "-frames:v", "1", str(inset_path),
        ],
        check=True,
    )

    img = make_topo_bg()
    img = alpha_layer(img, lambda d: (draw_brand_corner(d), draw_badge(d, 52, 92, "ALL IN ONE")))

    d = ImageDraw.Draw(img)
    d.text((52, 138), "Plan the whole day.", font=f_bold(46), fill=WHITE)

    # Left: framed real app screenshot
    fx, fy, fw, fh = 52, 220, 560, 350
    shot = Image.open(inset_path).convert("RGBA").resize((fw, fh), Image.LANCZOS)
    mask = Image.new("L", (fw, fh), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, fw, fh], radius=18, fill=255)
    img = alpha_layer(img, lambda ld: ld.rounded_rectangle([fx - 3, fy - 3, fx + fw + 3, fy + fh + 3], radius=20, fill=(255, 255, 255, 42)))
    img.paste(shot, (fx, fy), mask)
    ImageDraw.Draw(img).text((52, 588), "Draw custom hikes · Trail closures · Live weather", font=f_reg(18), fill=MUTED)

    # Right: 4 crisp feature cards
    feats = [
        ("SBB Connections", "Trains & buses there and back, for the day you pick"),
        ("Hourly Weather & Plan", "Sun, rain, wind, snow, and a full day schedule"),
        ("Draw Your Own Hikes", "Snap to trails, save locally, and share as a link"),
        ("3D Flyover & Video", "Fly the route in 3D and export a video to share"),
    ]
    def _feats(cd):
        rx, ry, rw, rh = 656, 220, 572, 96
        for title, desc in feats:
            cd.rounded_rectangle([rx, ry, rx + rw, ry + rh], radius=16, fill=CARD_BG, outline=CARD_BORDER, width=2)
            cd.ellipse([rx + 24, ry + 39, rx + 42, ry + 57], fill=RED)
            cd.text((rx + 60, ry + 20), title, font=f_bold(24), fill=WHITE)
            cd.text((rx + 60, ry + 54), desc, font=f_reg(17), fill=MUTED)
            ry += 110
    img = alpha_layer(img, _feats)

    img.convert("RGB").save(OUT / "scene7_features.png")


def build_scene8_outro_bg():
    img = make_topo_bg()
    d = ImageDraw.Draw(img, "RGBA")

    t1 = "Stop switching apps."
    t2 = "Plan smarter. Hike higher."
    b1 = d.textbbox((0, 0), t1, font=f_bold(54))
    b2 = d.textbbox((0, 0), t2, font=f_reg(30))
    d.text(((W - (b1[2] - b1[0])) / 2, 392), t1, font=f_bold(54), fill=WHITE)
    d.text(((W - (b2[2] - b2[0])) / 2, 466), t2, font=f_reg(30), fill=MUTED)

    pill_w, pill_h = 310, 66
    px = (W - pill_w) / 2
    py = 540
    d.rounded_rectangle([px, py, px + pill_w, py + pill_h], radius=33, fill=RED)
    ut = "heywalter.ch"
    ub = d.textbbox((0, 0), ut, font=f_bold(28))
    d.text(((W - (ub[2] - ub[0])) / 2, py + 16), ut, font=f_bold(28), fill=WHITE)

    img.convert("RGB").save(OUT / "scene8_outro_bg.png")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    build_scene1_pain()
    build_scene2_missing()
    build_scene3_intro_bg()
    by_id = {s.id: s for s in SCENES}
    for scene_id, filename in [("04_trails", "overlay_04.png"), ("05_3d", "overlay_05.png")]:
        s = by_id[scene_id]
        build_lower_third(filename, s.kicker, s.title, s.subtitle)
    build_lower_third(
        "overlay_06_fog.png",
        "3D FOG FORECAST",
        "Spot the line above the sea of fog",
        "Check fog cover directly on the 3D terrain before leaving home.",
    )
    build_lower_third(
        "overlay_06_cloud.png",
        "3D CLOUD COVER",
        "Up to 5 days ahead",
        "See where clouds sit over peaks and valleys — find the sunny window.",
    )
    build_scene7_features()
    build_scene8_outro_bg()
    print("All scene visuals generated in", OUT)


if __name__ == "__main__":
    main()
