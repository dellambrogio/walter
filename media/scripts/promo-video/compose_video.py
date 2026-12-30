import json
import subprocess
from pathlib import Path

REPO = Path("/home/mda/wcode/walter")
SCRATCH = REPO / "media" / ".tmp" / "promo-video"
SCENES_DIR = SCRATCH / "scenes"
AUDIO_DIR = SCRATCH / "audio"
BUILD_DIR = SCRATCH / "build"
BUILD_DIR.mkdir(parents=True, exist_ok=True)

FINAL_OUT = REPO / "media" / ".tmp" / "walter-promo.mp4"
FINAL_OUT.parent.mkdir(parents=True, exist_ok=True)

W, H, FPS = 1280, 720, 30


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


def run(cmd):
    subprocess.run(cmd, check=True)


def render_static_motion_scene(idx, img_path, audio_path, pad=0.45, zoom_end=1.045):
    audio_dur = probe_duration(audio_path)
    dur = audio_dur + pad
    frames = int(round(dur * FPS))
    out = BUILD_DIR / f"seg_{idx:02d}.mp4"
    zoom_step = (zoom_end - 1.0) / max(frames, 1)

    vf = (
        f"scale=2560:1440,"
        f"zoompan=z='min(zoom+{zoom_step:.6f},{zoom_end})':"
        f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
        f"d={frames}:s={W}x{H}:fps={FPS},"
        f"fade=t=in:st=0:d=0.35,fade=t=out:st={dur - 0.35:.3f}:d=0.35,format=yuv420p"
    )
    af = f"adelay=180|180,apad=whole_dur={dur:.3f},aformat=sample_rates=48000:channel_layouts=stereo"
    run([
        "ffmpeg", "-v", "error", "-y",
        "-loop", "1", "-i", str(img_path),
        "-i", str(audio_path),
        "-vf", vf,
        "-af", af,
        "-t", f"{dur:.3f}",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", str(FPS),
        "-c:a", "aac", "-b:a", "192k",
        str(out),
    ])
    print(f"Built seg_{idx:02d}.mp4 ({dur:.2f}s)")
    return out


def render_logo_scene(idx, bg_path, audio_path, logo_y=155, pad=0.5):
    audio_dur = probe_duration(audio_path)
    dur = audio_dur + pad
    out = BUILD_DIR / f"seg_{idx:02d}.mp4"

    # Key out logo.gif's solid near-black backdrop so white "Walter" + red "+" float seamlessly
    fc = (
        f"[0:v]scale={W}:{H},format=rgba[bg];"
        f"[1:v]fps={FPS},scale=620:-1:flags=lanczos,format=rgba,"
        f"colorkey=0x111111:0.12:0.08[logo];"
        f"[bg][logo]overlay=(W-w)/2:{logo_y}:shortest=0:eof_action=repeat,"
        f"fade=t=in:st=0:d=0.35,fade=t=out:st={dur - 0.45:.3f}:d=0.45,format=yuv420p[v];"
        f"[2:a]adelay=200|200,apad=whole_dur={dur:.3f},aformat=sample_rates=48000:channel_layouts=stereo[a]"
    )
    run([
        "ffmpeg", "-v", "error", "-y",
        "-loop", "1", "-t", f"{dur:.3f}", "-i", str(bg_path),
        "-t", "6.0", "-i", str(REPO / "media" / "artifacts" / "logo.gif"),
        "-i", str(audio_path),
        "-filter_complex", fc,
        "-map", "[v]", "-map", "[a]",
        "-t", f"{dur:.3f}",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", str(FPS),
        "-c:a", "aac", "-b:a", "192k",
        str(out),
    ])
    print(f"Built seg_{idx:02d}.mp4 ({dur:.2f}s)")
    return out


def render_video_overlay_scene(idx, video_path, overlay_path, audio_path, start_s=0.0, clip_s=15.0, pad=0.45):
    audio_dur = probe_duration(audio_path)
    dur = audio_dur + pad
    speed_factor = clip_s / dur  # >1 speeds up slightly, <1 slows down slightly
    out = BUILD_DIR / f"seg_{idx:02d}.mp4"

    fc = (
        f"[0:v]trim=start={start_s}:duration={clip_s},setpts=(PTS-STARTPTS)/{speed_factor:.4f},"
        f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS}[vid];"
        f"[1:v]scale={W}:{H}[ov];"
        f"[vid][ov]overlay=0:0,fade=t=in:st=0:d=0.35,fade=t=out:st={dur - 0.35:.3f}:d=0.35,format=yuv420p[v];"
        f"[2:a]adelay=180|180,apad=whole_dur={dur:.3f},aformat=sample_rates=48000:channel_layouts=stereo[a]"
    )
    run([
        "ffmpeg", "-v", "error", "-y",
        "-i", str(video_path),
        "-loop", "1", "-t", f"{dur:.3f}", "-i", str(overlay_path),
        "-i", str(audio_path),
        "-filter_complex", fc,
        "-map", "[v]", "-map", "[a]",
        "-t", f"{dur:.3f}",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", str(FPS),
        "-c:a", "aac", "-b:a", "192k",
        str(out),
    ])
    print(f"Built seg_{idx:02d}.mp4 ({dur:.2f}s)")
    return out


def render_kenburns_overlay_scene(idx, photo_path, overlay_path, audio_path, pad=0.45, zoom_end=1.10):
    audio_dur = probe_duration(audio_path)
    dur = audio_dur + pad
    frames = int(round(dur * FPS))
    zoom_step = (zoom_end - 1.0) / max(frames, 1)
    out = BUILD_DIR / f"seg_{idx:02d}.mp4"

    fc = (
        f"[0:v]scale=2560:1440:force_original_aspect_ratio=increase,crop=2560:1440,"
        f"zoompan=z='min(zoom+{zoom_step:.6f},{zoom_end})':"
        f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
        f"d={frames}:s={W}x{H}:fps={FPS}[bg];"
        f"[1:v]scale={W}:{H}[ov];"
        f"[bg][ov]overlay=0:0,fade=t=in:st=0:d=0.35,fade=t=out:st={dur - 0.35:.3f}:d=0.35,format=yuv420p[v];"
        f"[2:a]adelay=180|180,apad=whole_dur={dur:.3f},aformat=sample_rates=48000:channel_layouts=stereo[a]"
    )
    run([
        "ffmpeg", "-v", "error", "-y",
        "-loop", "1", "-i", str(photo_path),
        "-loop", "1", "-t", f"{dur:.3f}", "-i", str(overlay_path),
        "-i", str(audio_path),
        "-filter_complex", fc,
        "-map", "[v]", "-map", "[a]",
        "-t", f"{dur:.3f}",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", str(FPS),
        "-c:a", "aac", "-b:a", "192k",
        str(out),
    ])
    print(f"Built seg_{idx:02d}.mp4 ({dur:.2f}s)")
    return out


def render_fog_cloud_scene(idx, fog_path, fog_ov, cloud_path, cloud_ov, audio_path, pad=0.45):
    audio_dur = probe_duration(audio_path)
    dur = audio_dur + pad
    half = dur / 2.0
    fade_d = 0.6
    d1 = half + fade_d / 2.0
    d2 = half + fade_d / 2.0
    f1 = int(round(d1 * FPS))
    f2 = int(round(d2 * FPS))
    out = BUILD_DIR / f"seg_{idx:02d}.mp4"

    fc = (
        f"[0:v]scale=2560:1440:force_original_aspect_ratio=increase,crop=2560:1440,"
        f"zoompan=z='min(zoom+{0.08 / max(f1, 1):.6f},1.08)':"
        f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={f1}:s={W}x{H}:fps={FPS}[p1];"
        f"[1:v]scale={W}:{H}[o1];"
        f"[p1][o1]overlay=0:0,format=yuv420p[s1];"
        f"[2:v]scale=2560:1440:force_original_aspect_ratio=increase,crop=2560:1440,"
        f"zoompan=z='min(zoom+{0.08 / max(f2, 1):.6f},1.08)':"
        f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={f2}:s={W}x{H}:fps={FPS}[p2];"
        f"[3:v]scale={W}:{H}[o2];"
        f"[p2][o2]overlay=0:0,format=yuv420p[s2];"
        f"[s1][s2]xfade=transition=fade:duration={fade_d}:offset={d1 - fade_d:.3f},"
        f"fade=t=in:st=0:d=0.35,fade=t=out:st={dur - 0.35:.3f}:d=0.35,format=yuv420p[v];"
        f"[4:a]adelay=180|180,apad=whole_dur={dur:.3f},aformat=sample_rates=48000:channel_layouts=stereo[a]"
    )
    run([
        "ffmpeg", "-v", "error", "-y",
        "-loop", "1", "-i", str(fog_path),
        "-loop", "1", "-t", f"{d1:.3f}", "-i", str(fog_ov),
        "-loop", "1", "-i", str(cloud_path),
        "-loop", "1", "-t", f"{d2:.3f}", "-i", str(cloud_ov),
        "-i", str(audio_path),
        "-filter_complex", fc,
        "-map", "[v]", "-map", "[a]",
        "-t", f"{dur:.3f}",
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", str(FPS),
        "-c:a", "aac", "-b:a", "192k",
        str(out),
    ])
    print(f"Built seg_{idx:02d}.mp4 ({dur:.2f}s)")
    return out


def main():
    fog_photo = REPO / ".tmp" / "wal-27-fog-clouds" / "result" / "fog3d-aerial-x.jpg"
    cloud_photo = REPO / ".tmp" / "wal-27-fog-clouds" / "result" / "cloud3d-aerial-x.jpg"

    segs = [
        render_static_motion_scene(1, SCENES_DIR / "scene1_pain.png", AUDIO_DIR / "01_pain_points.mp3", pad=0.45, zoom_end=1.045),
        render_static_motion_scene(2, SCENES_DIR / "scene2_missing.png", AUDIO_DIR / "02_missing.mp3", pad=0.45, zoom_end=1.04),
        render_logo_scene(3, SCENES_DIR / "scene3_intro_bg.png", AUDIO_DIR / "03_intro.mp3", logo_y=158, pad=0.5),
        render_video_overlay_scene(4, REPO / "media" / "artifacts" / "walter.mp4", SCENES_DIR / "overlay_04.png", AUDIO_DIR / "04_trails.mp3", start_s=0.0, clip_s=15.0, pad=0.4),
        render_kenburns_overlay_scene(5, REPO / "media" / "artifacts" / "screenshot-3d.jpg", SCENES_DIR / "overlay_05.png", AUDIO_DIR / "05_3d.mp3", pad=0.4, zoom_end=1.11),
        render_fog_cloud_scene(6, fog_photo, SCENES_DIR / "overlay_06_fog.png", cloud_photo, SCENES_DIR / "overlay_06_cloud.png", AUDIO_DIR / "06_fog_clouds.mp3", pad=0.45),
        render_static_motion_scene(7, SCENES_DIR / "scene7_features.png", AUDIO_DIR / "07_plan_flyover.mp3", pad=0.45, zoom_end=1.03),
        render_logo_scene(8, SCENES_DIR / "scene8_outro_bg.png", AUDIO_DIR / "08_outro.mp3", logo_y=138, pad=1.1),
    ]

    concat_list = BUILD_DIR / "concat.txt"
    concat_list.write_text("\n".join(f"file '{p.resolve()}'" for p in segs) + "\n")

    run([
        "ffmpeg", "-v", "error", "-y",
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
