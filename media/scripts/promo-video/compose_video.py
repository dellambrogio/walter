"""Assemble scenes, voiceover, and app footage into media/.tmp/walter-promo.mp4.

Usage:
    python3 media/scripts/promo-video/compose_video.py
"""

import subprocess
from pathlib import Path

from scenes import (
    ARTIFACTS_DIR,
    AUDIO_DIR,
    BUILD_DIR,
    CLOUD_PHOTO,
    FINAL_OUT,
    FOG_PHOTO,
    FPS,
    HEIGHT,
    SCENES,
    SCENES_DIR,
    WIDTH,
    Scene,
)

VIDEO_CODEC = ["-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", str(FPS)]
AUDIO_CODEC = ["-c:a", "aac", "-b:a", "192k"]
W, H = WIDTH, HEIGHT


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def run_ffmpeg(args: list[str]) -> None:
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True)


def audio_filter(dur: float, delay_ms: int = 180) -> str:
    return (
        f"adelay={delay_ms}|{delay_ms},"
        f"apad=whole_dur={dur:.3f},"
        "aformat=sample_rates=48000:channel_layouts=stereo"
    )


def fade_filter(dur: float, out_d: float = 0.35) -> str:
    return f"fade=t=in:st=0:d=0.35,fade=t=out:st={dur - out_d:.3f}:d={out_d},format=yuv420p"


def zoompan_filter(frames: int, zoom_end: float) -> str:
    step = (zoom_end - 1.0) / max(frames, 1)
    return (
        f"scale=2560:1440:force_original_aspect_ratio=increase,crop=2560:1440,"
        f"zoompan=z='min(zoom+{step:.6f},{zoom_end})':"
        f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
        f"d={frames}:s={W}x{H}:fps={FPS}"
    )


def render_static(idx: int, img_path: Path, scene: Scene, audio_path: Path) -> Path:
    dur = probe_duration(audio_path) + scene.pad
    frames = int(round(dur * FPS))
    out = BUILD_DIR / f"seg_{idx:02d}.mp4"
    run_ffmpeg([
        "-loop", "1", "-i", str(img_path),
        "-i", str(audio_path),
        "-vf", f"{zoompan_filter(frames, scene.zoom_end)},{fade_filter(dur)}",
        "-af", audio_filter(dur),
        "-t", f"{dur:.3f}",
        *VIDEO_CODEC, *AUDIO_CODEC,
        str(out),
    ])
    return out


def render_logo(idx: int, bg_path: Path, scene: Scene, audio_path: Path) -> Path:
    dur = probe_duration(audio_path) + scene.pad
    out = BUILD_DIR / f"seg_{idx:02d}.mp4"
    fc = (
        f"[0:v]scale={W}:{H},format=rgba[bg];"
        f"[1:v]fps={FPS},scale=620:-1:flags=lanczos,format=rgba,"
        f"colorkey=0x111111:0.12:0.08[logo];"
        f"[bg][logo]overlay=(W-w)/2:{scene.logo_y}:shortest=0:eof_action=repeat,"
        f"{fade_filter(dur, out_d=0.45)}[v];"
        f"[2:a]{audio_filter(dur, delay_ms=200)}[a]"
    )
    run_ffmpeg([
        "-loop", "1", "-t", f"{dur:.3f}", "-i", str(bg_path),
        "-t", "6.0", "-i", str(ARTIFACTS_DIR / "logo.gif"),
        "-i", str(audio_path),
        "-filter_complex", fc,
        "-map", "[v]", "-map", "[a]",
        "-t", f"{dur:.3f}",
        *VIDEO_CODEC, *AUDIO_CODEC,
        str(out),
    ])
    return out


def render_video_overlay(
    idx: int,
    video_path: Path,
    overlay_path: Path,
    scene: Scene,
    audio_path: Path,
    clip_s: float = 15.0,
) -> Path:
    dur = probe_duration(audio_path) + scene.pad
    speed_factor = clip_s / dur
    out = BUILD_DIR / f"seg_{idx:02d}.mp4"
    fc = (
        f"[0:v]trim=start=0:duration={clip_s},setpts=(PTS-STARTPTS)/{speed_factor:.4f},"
        f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS}[vid];"
        f"[1:v]scale={W}:{H}[ov];"
        f"[vid][ov]overlay=0:0,{fade_filter(dur)}[v];"
        f"[2:a]{audio_filter(dur)}[a]"
    )
    run_ffmpeg([
        "-i", str(video_path),
        "-loop", "1", "-t", f"{dur:.3f}", "-i", str(overlay_path),
        "-i", str(audio_path),
        "-filter_complex", fc,
        "-map", "[v]", "-map", "[a]",
        "-t", f"{dur:.3f}",
        *VIDEO_CODEC, *AUDIO_CODEC,
        str(out),
    ])
    return out


def render_kenburns_overlay(
    idx: int,
    photo_path: Path,
    overlay_path: Path,
    scene: Scene,
    audio_path: Path,
) -> Path:
    dur = probe_duration(audio_path) + scene.pad
    frames = int(round(dur * FPS))
    out = BUILD_DIR / f"seg_{idx:02d}.mp4"
    fc = (
        f"[0:v]{zoompan_filter(frames, scene.zoom_end)}[bg];"
        f"[1:v]scale={W}:{H}[ov];"
        f"[bg][ov]overlay=0:0,{fade_filter(dur)}[v];"
        f"[2:a]{audio_filter(dur)}[a]"
    )
    run_ffmpeg([
        "-loop", "1", "-i", str(photo_path),
        "-loop", "1", "-t", f"{dur:.3f}", "-i", str(overlay_path),
        "-i", str(audio_path),
        "-filter_complex", fc,
        "-map", "[v]", "-map", "[a]",
        "-t", f"{dur:.3f}",
        *VIDEO_CODEC, *AUDIO_CODEC,
        str(out),
    ])
    return out


def render_fog_cloud(idx: int, scene: Scene, audio_path: Path) -> Path:
    dur = probe_duration(audio_path) + scene.pad
    fade_d = 0.6
    seg_d = dur / 2.0 + fade_d / 2.0
    frames = int(round(seg_d * FPS))
    out = BUILD_DIR / f"seg_{idx:02d}.mp4"
    fc = (
        f"[0:v]{zoompan_filter(frames, 1.08)}[p1];"
        f"[1:v]scale={W}:{H}[o1];"
        f"[p1][o1]overlay=0:0,format=yuv420p[s1];"
        f"[2:v]{zoompan_filter(frames, 1.08)}[p2];"
        f"[3:v]scale={W}:{H}[o2];"
        f"[p2][o2]overlay=0:0,format=yuv420p[s2];"
        f"[s1][s2]xfade=transition=fade:duration={fade_d}:offset={seg_d - fade_d:.3f},"
        f"{fade_filter(dur)}[v];"
        f"[4:a]{audio_filter(dur)}[a]"
    )
    run_ffmpeg([
        "-loop", "1", "-i", str(FOG_PHOTO),
        "-loop", "1", "-t", f"{seg_d:.3f}", "-i", str(SCENES_DIR / "overlay_06_fog.png"),
        "-loop", "1", "-i", str(CLOUD_PHOTO),
        "-loop", "1", "-t", f"{seg_d:.3f}", "-i", str(SCENES_DIR / "overlay_06_cloud.png"),
        "-i", str(audio_path),
        "-filter_complex", fc,
        "-map", "[v]", "-map", "[a]",
        "-t", f"{dur:.3f}",
        *VIDEO_CODEC, *AUDIO_CODEC,
        str(out),
    ])
    return out


def require_files(paths: list[Path]) -> None:
    missing = [p for p in paths if not p.exists()]
    if missing:
        joined = "\n  - ".join(str(p) for p in missing)
        raise FileNotFoundError(f"Missing required input files:\n  - {joined}")


def build_segment(idx: int, scene: Scene) -> Path:
    audio_path = AUDIO_DIR / f"{scene.id}.mp3"
    if scene.id == "01_pain_points":
        out = render_static(idx, SCENES_DIR / "scene1_pain.png", scene, audio_path)
    elif scene.id == "02_missing":
        out = render_static(idx, SCENES_DIR / "scene2_missing.png", scene, audio_path)
    elif scene.id == "03_intro":
        out = render_logo(idx, SCENES_DIR / "scene3_intro_bg.png", scene, audio_path)
    elif scene.id == "04_trails":
        out = render_video_overlay(
            idx, ARTIFACTS_DIR / "walter.mp4", SCENES_DIR / "overlay_04.png", scene, audio_path
        )
    elif scene.id == "05_3d":
        out = render_kenburns_overlay(
            idx, ARTIFACTS_DIR / "screenshot-3d.jpg", SCENES_DIR / "overlay_05.png", scene, audio_path
        )
    elif scene.id == "06_fog_clouds":
        out = render_fog_cloud(idx, scene, audio_path)
    elif scene.id == "07_plan_flyover":
        out = render_static(idx, SCENES_DIR / "scene7_features.png", scene, audio_path)
    elif scene.id == "08_outro":
        out = render_logo(idx, SCENES_DIR / "scene8_outro_bg.png", scene, audio_path)
    else:
        raise ValueError(f"Unknown scene id: {scene.id}")
    print(f"Built {out.name} ({probe_duration(out):.2f}s)")
    return out


def main() -> None:
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    FINAL_OUT.parent.mkdir(parents=True, exist_ok=True)

    require_files([
        ARTIFACTS_DIR / "logo.gif",
        ARTIFACTS_DIR / "walter.mp4",
        ARTIFACTS_DIR / "screenshot-3d.jpg",
        FOG_PHOTO,
        CLOUD_PHOTO,
        *(AUDIO_DIR / f"{s.id}.mp3" for s in SCENES),
    ])

    segs = [build_segment(idx, scene) for idx, scene in enumerate(SCENES, start=1)]

    concat_list = BUILD_DIR / "concat.txt"
    concat_list.write_text("\n".join(f"file '{p.resolve()}'" for p in segs) + "\n")

    run_ffmpeg([
        "-f", "concat", "-safe", "0", "-i", str(concat_list),
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-movflags", "+faststart",
        str(FINAL_OUT),
    ])

    final_dur = probe_duration(FINAL_OUT)
    size_mb = FINAL_OUT.stat().st_size / (1024 * 1024)
    print(f"DONE: {FINAL_OUT} | {final_dur:.2f}s | {size_mb:.2f} MB")


if __name__ == "__main__":
    main()
