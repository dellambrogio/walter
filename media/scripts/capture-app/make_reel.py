"""Build a punchy ~20 s silent README reel (walter.mp4 + walter.gif) from the best captured frames.

Uses smooth Ken Burns motion, clean crossfades, minimal Swiss-style caption pills,
and the animated Walter+ logo outro — no slow cursor wandering or choppy 1 fps screencast waits.

Usage:
    python3 media/scripts/capture-app/make_reel.py
"""

import math
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

REPO = Path(__file__).resolve().parents[3]
FRAMES = REPO / "media" / ".tmp" / "walter-demo" / "frames"
TMP = REPO / "media" / ".tmp" / "reel"
ARTIFACTS = REPO / "media" / "artifacts"
OUT_MP4 = ARTIFACTS / "walter.mp4"
OUT_GIF = ARTIFACTS / "walter.gif"

FOG_PHOTO = REPO / ".tmp" / "wal-27-fog-clouds" / "result" / "fog3d-aerial-x.jpg"
CLOUD_PHOTO = REPO / ".tmp" / "wal-27-fog-clouds" / "result" / "cloud3d-aerial-x.jpg"

W, H, FPS = 1280, 800, 30
RED = (220, 53, 43)
WHITE = (248, 250, 252)
MUTED = (203, 213, 225)


def _font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = (
        [
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        ]
        if bold
        else [
            "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        ]
    )
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def make_caption_overlay(out_path: Path, kicker: str, headline: str) -> None:
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, "RGBA")

    # Subtle bottom gradient so text is always crisp
    for y in range(H - 180, H):
        t = (y - (H - 180)) / 180
        d.line([(0, y), (W, y)], fill=(10, 13, 18, int(195 * (t ** 1.4))))

    # Compact floating glass pill bottom-left
    x, y, pad_x = 40, H - 108, 24
    kf, hf = _font(14, bold=True), _font(28, bold=True)
    kb = d.textbbox((0, 0), kicker, font=kf)
    hb = d.textbbox((0, 0), headline, font=hf)
    cw = max(kb[2] - kb[0], hb[2] - hb[0]) + pad_x * 2 + 18
    ch = 76
    d.rounded_rectangle([x, y, x + cw, y + ch], radius=16, fill=(14, 17, 23, 222), outline=(255, 255, 255, 52), width=2)
    d.rounded_rectangle([x + 14, y + 16, x + 20, y + ch - 16], radius=3, fill=RED)
    d.text((x + 32, y + 12), kicker, font=kf, fill=(255, 128, 118))
    d.text((x + 32, y + 32), headline, font=hf, fill=WHITE)
    img.save(out_path)


def make_outro_bg(out_path: Path) -> None:
    img = Image.new("RGBA", (W, H), (14, 17, 23, 255))
    d = ImageDraw.Draw(img, "RGBA")
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(12 + 10 * t), int(15 + 12 * t), int(21 + 18 * t), 255))

    contours = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cd = ImageDraw.Draw(contours)
    for k in range(12):
        base_y = 50 + k * 66
        pts = [
            (x, base_y + 26 * math.sin(x * 0.0055 + k * 0.7) + 12 * math.cos(x * 0.011 - k * 0.4))
            for x in range(0, W + 20, 16)
        ]
        cd.line(pts, fill=(255, 255, 255, 14 if k % 2 == 0 else 8), width=2)
    img = Image.alpha_composite(img, contours)

    d = ImageDraw.Draw(img, "RGBA")
    tagline = "Everything for your Swiss day hike. In one fast, free map."
    tf = _font(26, bold=False)
    tb = d.textbbox((0, 0), tagline, font=tf)
    d.text(((W - (tb[2] - tb[0])) / 2, 470), tagline, font=tf, fill=MUTED)

    pw, ph = 280, 62
    px, py = (W - pw) / 2, 540
    d.rounded_rectangle([px, py, px + pw, py + ph], radius=31, fill=RED)
    uf = _font(26, bold=True)
    ub = d.textbbox((0, 0), "heywalter.ch", font=uf)
    d.text(((W - (ub[2] - ub[0])) / 2, py + 15), "heywalter.ch", font=uf, fill=WHITE)
    img.convert("RGB").save(out_path)


def run_ffmpeg(args: list[str]) -> None:
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True)


def render_kenburns(
    out: Path,
    photo: Path,
    overlay: Path,
    dur: float,
    z_start: float = 1.0,
    z_end: float = 1.09,
    focus_x: float = 0.5,
    focus_y: float = 0.5,
) -> Path:
    frames = int(round(dur * FPS))
    z_expr = f"{z_start}+({z_end - z_start})*on/{max(frames - 1, 1)}"
    fc = (
        f"[0:v]scale=2560:1600:force_original_aspect_ratio=increase,crop=2560:1600,"
        f"zoompan=z='{z_expr}':"
        f"x='max(0,min(iw-iw/zoom,iw*{focus_x}-iw/zoom/2))':"
        f"y='max(0,min(ih-ih/zoom,ih*{focus_y}-ih/zoom/2))':"
        f"d={frames}:s={W}x{H}:fps={FPS}[bg];"
        f"[1:v]scale={W}:{H}[ov];"
        f"[bg][ov]overlay=0:0,format=yuv420p[v]"
    )
    run_ffmpeg([
        "-loop", "1", "-i", str(photo),
        "-loop", "1", "-t", f"{dur:.3f}", "-i", str(overlay),
        "-filter_complex", fc,
        "-map", "[v]", "-t", f"{dur:.3f}",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", str(FPS),
        str(out),
    ])
    return out


def render_outro(out: Path, bg: Path, dur: float = 3.5) -> Path:
    fc = (
        f"[0:v]scale={W}:{H},format=rgba[bg];"
        f"[1:v]fps={FPS},scale=600:-1:flags=lanczos,format=rgba,"
        f"colorkey=0x111111:0.12:0.08[logo];"
        f"[bg][logo]overlay=(W-w)/2:195:shortest=0:eof_action=repeat,format=yuv420p[v]"
    )
    run_ffmpeg([
        "-loop", "1", "-t", f"{dur:.3f}", "-i", str(bg),
        "-t", "6.0", "-i", str(ARTIFACTS / "logo.gif"),
        "-filter_complex", fc,
        "-map", "[v]", "-t", f"{dur:.3f}",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", str(FPS),
        str(out),
    ])
    return out


def xfade_chain(segs: list[tuple[Path, float]], out: Path, fade_d: float = 0.45) -> None:
    inputs: list[str] = []
    for path, _ in segs:
        inputs.extend(["-i", str(path)])

    parts: list[str] = []
    prev = "[0:v]"
    offset = segs[0][1] - fade_d
    for i in range(1, len(segs)):
        nxt = f"[{i}:v]"
        label = f"[v{i}]" if i < len(segs) - 1 else "[vout]"
        parts.append(f"{prev}{nxt}xfade=transition=fade:duration={fade_d}:offset={offset:.3f}{label}")
        prev = label
        offset += segs[i][1] - fade_d

    total = sum(d for _, d in segs) - fade_d * (len(segs) - 1)
    fc = ";".join(parts) + f";[vout]fade=t=in:st=0:d=0.35,fade=t=out:st={total - 0.5:.3f}:d=0.5,format=yuv420p[final]"
    run_ffmpeg([
        *inputs,
        "-filter_complex", fc,
        "-map", "[final]",
        "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-tune", "animation",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        str(out),
    ])


def main() -> None:
    TMP.mkdir(parents=True, exist_ok=True)
    ARTIFACTS.mkdir(parents=True, exist_ok=True)

    # Captions
    ov_fly = TMP / "ov_fly.png"
    ov_3d = TMP / "ov_3d.png"
    ov_wx = TMP / "ov_wx.png"
    ov_plan = TMP / "ov_plan.png"
    outro_bg = TMP / "outro_bg.png"

    make_caption_overlay(ov_fly, "3D FLYOVER", "Preview the whole hike in live weather")
    make_caption_overlay(ov_3d, "TRUE 3D TERRAIN", "Every SchweizMobil trail on swisstopo")
    make_caption_overlay(ov_wx, "WEATHER IN 3D", "Fog, clouds, rain & sunlight — 5 days ahead")
    make_caption_overlay(ov_plan, "FULL DAY PLAN", "SBB trains, hike & hourly weather in one view")
    make_outro_bg(outro_bg)

    # Hero shots
    s1 = render_kenburns(TMP / "s1_fly.mp4", FRAMES / "00640.jpg", ov_fly, 4.2, z_start=1.02, z_end=1.14, focus_x=0.48, focus_y=0.46)
    s2 = render_kenburns(TMP / "s2_3d.mp4", FRAMES / "00140.jpg", ov_3d, 4.2, z_start=1.00, z_end=1.11, focus_x=0.42, focus_y=0.44)
    wx_src = FOG_PHOTO if FOG_PHOTO.exists() else (FRAMES / "00520.jpg")
    s3 = render_kenburns(TMP / "s3_wx.mp4", wx_src, ov_wx, 4.0, z_start=1.00, z_end=1.10, focus_x=0.50, focus_y=0.45)
    s4 = render_kenburns(TMP / "s4_plan.mp4", FRAMES / "00630.jpg", ov_plan, 4.8, z_start=1.02, z_end=1.22, focus_x=0.72, focus_y=0.46)
    s5 = render_outro(TMP / "s5_outro.mp4", outro_bg, 3.6)

    segs = [(s1, 4.2), (s2, 4.2), (s3, 4.0), (s4, 4.8), (s5, 3.6)]
    xfade_chain(segs, OUT_MP4, fade_d=0.45)

    # Lightweight README GIF (600 px, 5 fps, 64 colors) — MP4 carries the full 30 fps quality
    run_ffmpeg([
        "-i", str(OUT_MP4),
        "-vf", "fps=5,scale=600:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle",
        str(OUT_GIF),
    ])

    dur = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(OUT_MP4)],
        text=True,
    ).strip()
    print(f"DONE: {OUT_MP4} ({float(dur):.1f}s, {OUT_MP4.stat().st_size / 1e6:.2f} MB)")
    print(f"DONE: {OUT_GIF} ({OUT_GIF.stat().st_size / 1e6:.2f} MB)")


if __name__ == "__main__":
    main()
