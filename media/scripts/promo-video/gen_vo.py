"""Generate promo video voiceover MP3s using edge-tts.

Usage:
    python3 media/scripts/promo-video/gen_vo.py [--force]
"""

import argparse
import asyncio
import json
from pathlib import Path

import edge_tts
from scenes import AUDIO_DIR, SCENES, VOICE_RATE, VOICES


async def pick_voice() -> str:
    test_path = AUDIO_DIR / "_test.mp3"
    for voice in VOICES:
        try:
            await edge_tts.Communicate("Hello from Walter.", voice, rate=VOICE_RATE).save(str(test_path))
            if test_path.exists() and test_path.stat().st_size > 1000:
                test_path.unlink(missing_ok=True)
                print(f"Using voice: {voice}")
                return voice
        except Exception as exc:
            print(f"Voice {voice} failed: {type(exc).__name__}")
    test_path.unlink(missing_ok=True)
    raise RuntimeError("No working edge-tts voice found")


async def generate_one(voice: str, scene_id: str, text: str, force: bool = False) -> Path:
    out_path = AUDIO_DIR / f"{scene_id}.mp3"
    if not force and out_path.exists() and out_path.stat().st_size > 1000:
        print(f"Cached {out_path.name}")
        return out_path

    last_err: Exception | None = None
    for attempt in range(3):
        try:
            await edge_tts.Communicate(text, voice, rate=VOICE_RATE).save(str(out_path))
            if out_path.exists() and out_path.stat().st_size > 1000:
                print(f"Generated {out_path.name} ({out_path.stat().st_size} bytes)")
                return out_path
        except Exception as exc:
            last_err = exc
            print(f"Retry {attempt + 1} for {scene_id}: {type(exc).__name__}")
            await asyncio.sleep(1.5)
    assert last_err is not None
    raise last_err


async def generate_all(force: bool = False) -> None:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    needs_gen = force or any(
        not (AUDIO_DIR / f"{s.id}.mp3").exists() or (AUDIO_DIR / f"{s.id}.mp3").stat().st_size <= 1000
        for s in SCENES
    )
    if not needs_gen:
        print("All voiceover files cached in", AUDIO_DIR)
        return

    voice = await pick_voice()
    meta = []
    for scene in SCENES:
        path = await generate_one(voice, scene.id, scene.voiceover, force=force)
        meta.append({"id": scene.id, "text": scene.voiceover, "file": path.name})
    (AUDIO_DIR / "script.json").write_text(json.dumps(meta, indent=2))
    print(f"Voiceover ready in {AUDIO_DIR}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate voiceover MP3s for promo video")
    parser.add_argument("--force", action="store_true", help="Regenerate cached MP3 files")
    args = parser.parse_args()
    asyncio.run(generate_all(force=args.force))


if __name__ == "__main__":
    main()
