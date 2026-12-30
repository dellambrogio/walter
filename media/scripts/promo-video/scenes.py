"""Single source of truth for the Walter promo video pipeline."""

from dataclasses import dataclass
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
ARTIFACTS_DIR = REPO / "media" / "artifacts"
TMP_DIR = REPO / "media" / ".tmp" / "promo-video"
SCENES_DIR = TMP_DIR / "scenes"
AUDIO_DIR = TMP_DIR / "audio"
BUILD_DIR = TMP_DIR / "build"
FINAL_OUT = REPO / "media" / ".tmp" / "walter-promo.mp4"

FOG_PHOTO = REPO / ".tmp" / "wal-27-fog-clouds" / "result" / "fog3d-aerial-x.jpg"
CLOUD_PHOTO = REPO / ".tmp" / "wal-27-fog-clouds" / "result" / "cloud3d-aerial-x.jpg"

WIDTH, HEIGHT, FPS = 1280, 720, 30

VOICES = [
    "en-US-ChristopherNeural",
    "en-US-GuyNeural",
    "en-GB-RyanNeural",
    "en-US-AriaNeural",
]
VOICE_RATE = "+3%"


@dataclass(frozen=True)
class Scene:
    id: str
    voiceover: str
    kind: str  # "static" | "logo" | "video" | "kenburns" | "fog_cloud"
    pad: float = 0.45
    zoom_end: float = 1.04
    logo_y: int = 158
    kicker: str = ""
    title: str = ""
    subtitle: str = ""


SCENES: list[Scene] = [
    Scene(
        id="01_pain_points",
        kind="static",
        zoom_end=1.045,
        voiceover=(
            "Still juggling four different apps just to plan one Swiss hike? "
            "swisstopo for maps. MeteoSchweiz for weather. SchweizMobil for trails. "
            "And SBB for trains."
        ),
    ),
    Scene(
        id="02_missing",
        kind="static",
        zoom_end=1.04,
        voiceover=(
            "And even after all that switching, common hiking apps still leave you blind. "
            "No 3D terrain. No fog or cloud layers. And no flyover before you go."
        ),
    ),
    Scene(
        id="03_intro",
        kind="logo",
        logo_y=158,
        pad=0.5,
        voiceover=(
            "Meet Walter. Everything you need to plan a Swiss day hike, "
            "together in one fast, free map."
        ),
    ),
    Scene(
        id="04_trails",
        kind="video",
        pad=0.4,
        kicker="EVERY SCHWEIZMOBIL STAGE",
        title="Search, filter & explore every trail",
        subtitle="Distance, time, ascent, difficulty, closures & elevation profiles built in.",
        voiceover=(
            "Search every SchweizMobil stage across Switzerland. "
            "Filter by distance, time, ascent, and difficulty, "
            "with trail closures and elevation profiles built right in."
        ),
    ),
    Scene(
        id="05_3d",
        kind="kenburns",
        pad=0.4,
        zoom_end=1.11,
        kicker="TRUE 3D TERRAIN",
        title="See every peak before you climb",
        subtitle="Via Alpina stage 11 below Eiger, Mönch & Jungfrau — one tap to 3D.",
        voiceover=(
            "Switch to 3D with one tap. Explore the peaks, the valleys, "
            "and your exact route below the Eiger, Mönch, and Jungfrau."
        ),
    ),
    Scene(
        id="06_fog_clouds",
        kind="fog_cloud",
        pad=0.45,
        voiceover=(
            "See fog and cloud cover directly on the 3D map, up to five days ahead, "
            "so you know exactly where the trail breaks above the clouds."
        ),
    ),
    Scene(
        id="07_plan_flyover",
        kind="static",
        zoom_end=1.03,
        voiceover=(
            "Get door-to-door train connections, hourly weather, and a full day plan. "
            "Draw your own hikes, and preview the whole route with a 3D flyover "
            "you can even export as a video."
        ),
    ),
    Scene(
        id="08_outro",
        kind="logo",
        logo_y=138,
        pad=1.1,
        voiceover="Stop switching apps. Plan your next Swiss hike at heywalter dot ch.",
    ),
]
