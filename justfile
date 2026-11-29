# Walter tasks. `just` lists them.
#
# The app is a static site (app/frontend) on GitHub Pages. Locally: a PostGIS build database (docker compose,
# only `db`) that the data scripts load and `export-static` turns into the data bundle the app reads.

compose := "docker compose -f app/infra/docker-compose.yml"
alembic := "cd data/db && " + justfile_directory() + "/.venv/bin/python -m alembic"

default:
    @just --list

# The app with hot reload on http://localhost:5173/walter/, reading data/processed (needs `just export-static`)
dev:
    cd app/frontend && npm ci --no-fund --no-audit --silent && npx vite --open /walter/

# Start the build database (data is kept in the db-data volume)
db-up:
    {{compose}} up -d --wait db

# Stop the build database (data is kept; `just nuke` deletes it)
down:
    {{compose}} down

# Stop and delete the build database volume
nuke:
    {{compose}} down -v

# Container status
ps:
    {{compose}} ps

# Write the data bundle to data/processed/static (`--personal`: also my hikes and travel times, git-ignored)
export-static *flags: db-up migrate
    .venv/bin/python data/export/export_static.py {{flags}}

# The latest MeteoSwiss forecast to data/processed/weather.json, for `just dev` (the site gets it from Actions)
weather:
    python3 -I data/weather/digest.py data/processed/weather.json

# Upload data/processed/static as a new GitHub Release and point data/release.txt at it (commit that file to deploy)
publish-data:
    #!/usr/bin/env bash
    set -euo pipefail
    test -f data/processed/static/stages.json || { echo "run 'just export-static' first" >&2; exit 1; }
    if [ -e data/processed/static/personal ]; then echo "personal data in the bundle: refusing" >&2; exit 1; fi
    tag="data-$(date +%Y%m%d-%H%M)"
    archive="$(mktemp -d)/walter-data.tar.gz"
    tar -czf "$archive" -C data/processed/static .
    gh release create "$tag" "$archive" --title "Data $tag" \
        --notes "Static data bundle for the site (public Swiss data only: SchweizMobil, swissTLM3D). See data/export/export_static.py."
    echo "$tag" > data/release.txt
    echo "Published $tag. Commit data/release.txt and push to main to deploy it."

# Tests: the app (vitest; the router comparison runs when the bundle exists) and the data scripts (pytest)
test:
    cd app/frontend && npm test
    .venv/bin/python -m pytest -q data

# Lint the app and the data scripts
lint:
    .venv/bin/ruff check data config.py
    .venv/bin/ruff format --check data config.py
    cd app/frontend && npx tsc -b && npm run lint

# Type-check the data scripts with pyrefly
typecheck:
    .venv/bin/pyrefly check

# New Alembic migration for the build database, e.g. `just migration "add stages"`
migration message: db-up
    {{alembic}} revision --autogenerate -m "{{message}}"

# Apply pending migrations to the build database
migrate: db-up
    {{alembic}} upgrade head

# Load SchweizMobil routes + stages into PostGIS (needs data/ref/wanderland_2056.gpkg)
load-schweizmobil: migrate
    .venv/bin/python data/preprocessing/load_schweizmobil.py

# Download the swissTLM3D roads/paths and lifts (~530 MB; only TLM_STRASSE and TLM_UEBRIGE_BAHN from the national zip)
download-tlm:
    .venv/bin/python data/preprocessing/download_tlm_strassen.py

# Load the swissTLM3D hiking trails as a routing graph, for drawing planned hikes (needs `just download-tlm`)
load-trails: migrate
    .venv/bin/python data/preprocessing/load_trails.py

# Load cable cars, gondolas, chairlifts and lifts for the "Lifts" layer (needs `just download-tlm`)
load-lifts: migrate
    .venv/bin/python data/preprocessing/load_lifts.py

# Load my detected hikes (data/processed/walks.geojson from detect_hikes.py), for the personal bundle
load-hikes: migrate
    .venv/bin/python data/ingest/load_hikes.py

# Trim the Swiss GTFS feed and build the OpenTripPlanner graph (inputs: see app/infra/otp/README.md)
otp-build:
    python3 -I data/preprocessing/trim_gtfs.py
    cp app/infra/otp/build-config.json app/infra/otp/router-config.json data/ref/otp/graph/
    {{compose}} --profile otp run --rm otp --build --save

# Serve the OTP graph on http://localhost:8090
otp:
    {{compose}} --profile otp up -d otp
    @just _wait-for http://localhost:8090/otp/ 300

# Stop OTP (it holds ~6 GB of RAM)
otp-stop:
    {{compose}} --profile otp stop otp

# Public transport times home <-> every stage, for the personal bundle (needs `just otp`); optional stage ids
travel-times *stages: migrate
    .venv/bin/python data/preprocessing/travel_times.py {{stages}}

_wait-for url timeout:
    #!/usr/bin/env bash
    for _ in $(seq {{timeout}}); do
        curl -fsS -o /dev/null "{{url}}" && exit 0
        sleep 1
    done
    echo "timed out waiting for {{url}}" >&2
    exit 1
