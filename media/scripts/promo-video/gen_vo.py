import asyncio
import json
from pathlib import Path
import edge_tts

OUT_DIR = Path(__file__).parents[2] / ".tmp" / "promo-video" / "audio"
OUT_DIR.mkdir(parents=True, exist_ok=True)

VOICES_TO_TRY = [
    "en-US-ChristopherNeural",
    "en-US-GuyNeural",
    "en-GB-RyanNeural",
    "en-US-AriaNeural",
]
RATE = "+3%"

SCENES = [
    ("01_pain_points", "Still juggling four different apps just to plan one Swiss hike? swisstopo for maps. MeteoSchweiz for weather. SchweizMobil for trails. And SBB for trains."),
    ("02_missing", "And even after all that switching, common hiking apps still leave you blind. No 3D terrain. No fog or cloud layers. And no flyover before you go."),
    ("03_intro", "Meet Walter. Everything you need to plan a Swiss day hike, together in one fast, free map."),
    ("04_trails", "Search every SchweizMobil stage across Switzerland. Filter by distance, time, ascent, and difficulty, with trail closures and elevation profiles built right in."),
    ("05_3d", "Switch to 3D with one tap. Explore the peaks, the valleys, and your exact route below the Eiger, Mönch, and Jungfrau."),
    ("06_fog_clouds", "See fog and cloud cover directly on the 3D map, up to five days ahead, so you know exactly where the trail breaks above the clouds."),
    ("07_plan_flyover", "Get door-to-door train connections, hourly weather, and a full day plan. Draw your own hikes, and preview the whole route with a 3D flyover you can even export as a video."),
    ("08_outro", "Stop switching apps. Plan your next Swiss hike at heywalter dot ch."),
]

async def pick_voice():
    for v in VOICES_TO_TRY:
        try:
            test_path = OUT_DIR / "_test.mp3"
            c = edge_tts.Communicate("Hello from Walter.", v, rate=RATE)
            await c.save(str(test_path))
            if test_path.exists() and test_path.stat().st_size > 1000:
                test_path.unlink(missing_ok=True)
                print(f"Using voice: {v}")
                return v
        except Exception as e:
            print(f"Voice {v} failed: {type(e).__name__}")
    raise RuntimeError("No working edge-tts voice found")

async def gen_one(voice, name, text):
    out_path = OUT_DIR / f"{name}.mp3"
    last_err = None
    for attempt in range(3):
        try:
            c = edge_tts.Communicate(text, voice, rate=RATE)
            await c.save(str(out_path))
            if out_path.exists() and out_path.stat().st_size > 1000:
                print(f"Generated {out_path.name} ({out_path.stat().st_size} bytes)")
                return out_path
        except Exception as e:
            last_err = e
            print(f"Retry {attempt+1} for {name}: {type(e).__name__}")
            await asyncio.sleep(1.5)
    raise last_err

async def main():
    voice = await pick_voice()
    meta = []
    for name, text in SCENES:
        out_path = await gen_one(voice, name, text)
        meta.append({"id": name, "text": text, "path": str(out_path), "voice": voice})
    (OUT_DIR / "script.json").write_text(json.dumps(meta, indent=2))

if __name__ == "__main__":
    asyncio.run(main())
