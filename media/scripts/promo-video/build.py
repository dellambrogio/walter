"""One-command builder for the Walter promo video.

Usage:
    python3 media/scripts/promo-video/build.py
    python3 media/scripts/promo-video/build.py --skip-vo
    python3 media/scripts/promo-video/build.py --force-vo
"""

import argparse
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

def main() -> None:
    parser = argparse.ArgumentParser(description="Build media/.tmp/walter-promo.mp4")
    parser.add_argument("--skip-vo", action="store_true", help="Reuse existing voiceover MP3s")
    parser.add_argument("--force-vo", action="store_true", help="Regenerate all voiceover MP3s")
    parser.add_argument("--only-visuals", action="store_true", help="Only regenerate scene PNGs")
    parser.add_argument("--only-compose", action="store_true", help="Only run ffmpeg composition")
    args = parser.parse_args()

    if args.only_visuals:
        import build_visuals

        build_visuals.main()
        return

    if args.only_compose:
        import compose_video

        compose_video.main()
        return

    if not args.skip_vo:
        import gen_vo

        asyncio.run(gen_vo.generate_all(force=args.force_vo))

    import build_visuals
    import compose_video

    build_visuals.main()
    compose_video.main()


if __name__ == "__main__":
    main()
