#!/usr/bin/env bash
# The demo from record.mjs's frames: walter.mp4 (1280×800, 15 fps) and walter.gif (720 px, 6 fps), both played
# 1.5× faster than recorded, written to media/artifacts/.
#   media/scripts/capture-app/encode.sh <work folder>
set -euo pipefail
work="${1:?usage: encode.sh <work folder>}"
here="$(cd "$(dirname "$0")/../../artifacts" && pwd)"
# Each frame as long as it was on screen
python3 - "$work" <<'PY'
import json, os, sys
work = sys.argv[1]
t = json.load(open(os.path.join(work, 'times.json')))
lines = []
for i in range(len(t)):
    d = t[i + 1] - t[i] if i + 1 < len(t) else 1.0
    lines.append(f"file 'frames/{i:05d}.jpg'\nduration {d:.4f}")
lines.append(f"file 'frames/{len(t) - 1:05d}.jpg'")
open(os.path.join(work, 'concat.txt'), 'w').write('\n'.join(lines))
PY
cd "$work"
ffmpeg -v error -y -f concat -safe 0 -i concat.txt -vf "setpts=PTS/1.5,fps=15,format=yuv420p" \
  -c:v libx264 -preset veryslow -crf 31 -tune animation -movflags +faststart "$here/walter.mp4"
ffmpeg -v error -y -i "$here/walter.mp4" \
  -vf "fps=6,scale=720:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle" \
  "$here/walter.gif"
ls -la "$here/walter.mp4" "$here/walter.gif"
