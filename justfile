# Walter tasks. `just` lists them.
#
# The app is a static site (web) on GitHub Pages; app is the one before 1.0, kept for reference. Locally: a PostGIS build database (docker compose,
# only `db`) that the data scripts load and `export-static` turns into the data bundle the app reads.

compose := "docker compose -f data/infra/docker-compose.yml"
otp_compose := "docker compose -f experimental/travel/docker-compose.yml"

default:
    @just --list

# The app with hot reload on http://localhost:5180/, and for a phone in the same Wi-Fi on the address it prints, reading data/processed (needs `just fetch-data` or `just export-static`); only says so when the forecast is old (`just weather` gets today's)
dev: weather-check
    cd web && npm ci --no-fund --no-audit --silent && npx vite --open /

# The app before 1.0 (app/, for reference, no longer online) with hot reload on http://localhost:5173/
dev-app: weather-check
    cd app && npm ci --no-fund --no-audit --silent && npx vite --open /

# Say when the fog, snow, wind, clouds or local forecast is missing or from before today (downloads nothing)
[private]
weather-check:
    #!/usr/bin/env bash
    today=$(date +%F)
    for d in fog snow wind clouds forecast; do
        f="data/processed/static/$d/index.json"
        [ "$d" = forecast ] && f="data/processed/static/$d/daily.json"
        if [ ! -f "$f" ] || [ "$(date -r "$f" +%F)" != "$today" ]; then
            echo "The $d forecast is missing or from before today: \`just weather\` gets today's." >&2
            exit 0
        fi
    done

# Make a new git worktree ready to work in (run it there): the main folder's venv, keys, private notes, QA results and download caches linked, its data bundle copied, the app's packages installed
worktree-setup:
    #!/usr/bin/env bash
    set -euo pipefail
    main="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"
    [ "$main" != "$PWD" ] || { echo "this is the main folder, not a worktree" >&2; exit 1; }
    for f in .venv .secrets .tmp data/raw qa/.runs qa/BUGS.md; do
        if [ -e "$main/$f" ] && [ ! -e "$f" ]; then ln -s "$main/$f" "$f"; fi
    done
    # a copy: the forecast scripts and exports of one worktree don't change another's
    if [ ! -e data/processed ]; then cp -r --preserve=timestamps "$main/data/processed" data/processed; fi
    (cd app && npm ci --no-fund --no-audit --silent)
    cd web && npm ci --no-fund --no-audit --silent

# The Python venv (.venv) with data/requirements.txt, made if missing with python3.14 (the deploy's; `brew install python@3.14`) or else python3 (macOS has no `python`)
venv:
    #!/usr/bin/env bash
    set -euo pipefail
    if [ ! -x .venv/bin/python ] || [ data/requirements.txt -nt .venv/.installed ]; then
        if [ ! -x .venv/bin/python ]; then
            py=$(command -v python3.14 || command -v python3)
            "$py" -m venv .venv || { rm -rf .venv; exit 1; }
        fi
        .venv/bin/python -m pip install --quiet --upgrade pip
        .venv/bin/python -m pip install --quiet -r data/requirements.txt
        touch .venv/.installed
    fi

# Start the build database and create its tables if missing (data/db/schema.sql; data is kept in the db-data volume)
db-up:
    {{compose}} up -d --wait db
    {{compose}} exec -T db psql -U walter -q -v ON_ERROR_STOP=1 -c "SET client_min_messages = warning" -f - < data/db/schema.sql

# Stop the build database (data is kept; `just nuke` deletes it)
down:
    {{compose}} down

# Stop and delete the build database volume
nuke:
    {{compose}} down -v

# Container status
ps:
    {{compose}} ps

# Write the data bundle to data/processed/static 
export-static *flags: venv db-up
    .venv/bin/python data/export/export_static.py {{flags}}

# The sea of fog from MeteoSwiss's newest ICON-CH1 and ICON-CH2 runs into the bundle (data/processed/static/fog/; ~170 MB download)
fog: venv
    .venv/bin/python data/weather/fog.py data/processed/static/fog

# The snow depth from MeteoSwiss's newest ICON-CH1 and ICON-CH2 runs into the bundle (data/processed/static/snow/; ~7 MB download)
snow: venv
    .venv/bin/python data/weather/snow.py data/processed/static/snow

# The wind and peak gusts from MeteoSwiss's newest ICON-CH1 and ICON-CH2 runs into the bundle (data/processed/static/wind/; ~95 MB download)
wind: venv
    .venv/bin/python data/weather/wind.py data/processed/static/wind

# Rain, snowfall, cloud cover and storms from MeteoSwiss's newest ICON-CH1 and ICON-CH2 runs into the bundle (data/processed/static/clouds/; ~90 MB download)
clouds: venv
    .venv/bin/python data/weather/clouds.py data/processed/static/clouds

# MeteoSwiss's local forecast, per day and hour by hour, into the bundle (data/processed/static/forecast/; ~260 MB download)
forecast: venv
    .venv/bin/python data/weather/forecast.py data/processed/static/forecast

# Today's avalanche bulletin from the SLF into the bundle (data/processed/static/avalanches/)
avalanches: venv
    .venv/bin/python data/weather/avalanches.py data/processed/static/avalanches

# This season's avalanche accidents from the SLF into the bundle (data/processed/static/accidents/; a few kB)
accidents: venv
    .venv/bin/python data/weather/accidents.py data/processed/static/accidents

# The closures on each stage's and ride's way and its rough line, for the sort Best for this day and the good rides, into the bundle (data/processed/static/ways/)
ways: venv
    .venv/bin/python data/weather/ways.py data/processed/static/ways

# The fog, snow depth, wind, clouds, local forecast, avalanche bulletin, accidents and ways at once (as the deploy makes them), sharing the files they have in common (CLCL and CLCM: fog and clouds)
weather: venv
    #!/usr/bin/env bash
    set -uo pipefail
    export WALTER_ICON_FILES="$(mktemp -d)"
    trap 'rm -rf "$WALTER_ICON_FILES"' EXIT
    failed=0
    for script in fog snow wind clouds forecast avalanches accidents ways; do
        .venv/bin/python "data/weather/$script.py" "data/processed/static/$script" || { echo "$script.py failed" >&2; failed=1; }
    done
    exit $failed

# Build the Android app, with the site's files and the hikes' data in it, and install it on the phone connected by USB, keeping its data: it then gets what a deploy changes by itself, so only a change to the app itself (android/, app/capacitor.config.ts) needs this
android:
    #!/usr/bin/env bash
    set -euo pipefail
    adb get-state >/dev/null || { echo "connect one phone by USB, with USB debugging on" >&2; exit 1; }
    test -f data/processed/static/stages.json || { echo "run 'just export-static' first" >&2; exit 1; }
    cd web
    npx tsc -b
    npx vite build --logLevel warn --outDir ../android/build/web --emptyOutDir
    python3 ../android/site_files_for_app.py pack ../android/build/web ../data/processed/static ../android/build/site
    cd ../app # Capacitor and its settings are still there
    npx cap sync android
    cd ../android
    jdk=/usr/lib/jvm/java-21-openjdk-amd64 # a full JDK: the default java may be a JRE, with no compiler
    if [ -z "${JAVA_HOME:-}" ] && [ -x "$jdk/bin/javac" ]; then export JAVA_HOME="$jdk"; fi
    ./gradlew assembleDebug --console=plain --quiet
    adb install -r app/build/outputs/apk/debug/app-debug.apk
    adb shell dumpsys package ch.heywalter.app | grep -m1 versionName

# The iPhone app's files: the site's and the hikes' data (ios/build/site), its version, then the Xcode project, on a Mac (Xcode 26): choose the iPhone and Run
ios: ios-files
    #!/usr/bin/env bash
    [ "$(uname)" = Darwin ] || { echo "ios/build is ready; the app itself needs a Mac, or the iPhone app workflow (.github/workflows/ios.yml)" >&2; exit 1; }
    open ios/Walter.xcodeproj

# The iPhone app in a simulator, without opening Xcode's window: made, built and started, on a Mac (Xcode 26). The simulator that's on, else the first iPhone, or the one named: just ios-sim "iPhone 18 Pro"
[positional-arguments]
ios-sim name="": ios-files
    #!/usr/bin/env bash
    set -euo pipefail
    [ "$(uname)" = Darwin ] || { echo "the simulator needs a Mac" >&2; exit 1; }
    phone="$(xcrun simctl list devices available -j | python3 -c '
    import json, sys
    name = sys.argv[1]
    all_ = [d for ds in json.load(sys.stdin)["devices"].values() for d in ds]
    fit = [d for d in all_ if (d["name"] == name if name else d["name"].startswith("iPhone"))]
    fit.sort(key=lambda d: d["state"] != "Booted")
    print(fit[0]["udid"] if fit else "")' "$1")"
    [ -n "$phone" ] || { echo "no such simulator: 'xcrun simctl list devices available' lists them, 'xcodebuild -downloadPlatform iOS' gets them" >&2; exit 1; }
    xcodebuild -project ios/Walter.xcodeproj -scheme Walter -configuration Debug -destination "id=$phone" \
        -derivedDataPath ios/build/xcode -quiet CODE_SIGNING_ALLOWED=NO build
    xcrun simctl bootstatus "$phone" -b >/dev/null
    apps="$(xcode-select -p)" # its window: DeviceHub from Xcode 27, Simulator before
    if [ -d "$apps/../Applications/DeviceHub.app" ]; then open "$apps/../Applications/DeviceHub.app"
    else open "$apps/Applications/Simulator.app" --args -CurrentDeviceUDID "$phone"; fi
    xcrun simctl install "$phone" ios/build/xcode/Build/Products/Debug-iphonesimulator/Walter.app
    xcrun simctl launch "$phone" ch.heywalter.app

# What Xcode needs beside the code: ios/build/site and ios/build/Version.xcconfig
[private]
ios-files:
    #!/usr/bin/env bash
    set -euo pipefail
    test -f data/processed/static/stages.json || { echo "run 'just export-static' first" >&2; exit 1; }
    cd web
    npx tsc -b
    npx vite build --logLevel warn --outDir ../ios/build/web --emptyOutDir
    python3 ../android/site_files_for_app.py pack ../ios/build/web ../data/processed/static ../ios/build/site
    version="$(node -p 'require("./package.json").version')"
    build="$(node -p 'const [a, b, c] = process.argv[1].split(".").map(Number); a * 10000 + b * 100 + c' "$version")"
    printf 'MARKETING_VERSION = %s\nCURRENT_PROJECT_VERSION = %s\n' "$version" "$build" > ../ios/build/Version.xcconfig

# The iPhone app's update and file tests (ios/Tests): with Swift here, else in Docker
test-ios:
    #!/usr/bin/env bash
    set -euo pipefail
    if command -v swift >/dev/null; then cd ios && exec swift test; fi
    docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD/ios:/ios" -w /ios swift:6.2 swift test

# Deploy: merge the current branch into main, push it (GitHub Actions builds and publishes to Pages) and follow the run
deploy: venv
    #!/usr/bin/env bash
    set -euo pipefail
    test -z "$(git status --porcelain)" || { echo "uncommitted changes: commit them first" >&2; exit 1; }
    branch="$(git branch --show-current)"
    # Fail here rather than in the Action: the build, then the tests and the lint, at the same time
    (cd web && npx tsc -b && npx vite build --logLevel warn)
    (cd web && npm test && npm run lint) & app=$!
    .venv/bin/python -m pytest -q data android & scripts=$!
    .venv/bin/ruff check data && .venv/bin/ruff format --check data & lint=$!
    failed=""
    for job in $app $scripts $lint; do wait "$job" || failed=1; done
    [ -z "$failed" ] || { echo "tests or lint failed: nothing pushed" >&2; exit 1; }
    git fetch -q origin main
    if [ "$branch" != main ]; then
        git checkout -q main
        git merge -q --ff-only origin/main
        git merge --no-edit "$branch"
    fi
    git push origin main
    [ "$branch" = main ] || git checkout -q "$branch"
    sha="$(git rev-parse origin/main)"
    run=""
    for _ in $(seq 30); do # GitHub takes a few seconds to list the run for the push
        run="$(gh run list --workflow deploy.yml --commit "$sha" --limit 1 --json databaseId -q '.[0].databaseId')"
        [ -n "$run" ] && break
        sleep 2
    done
    [ -n "$run" ] || { echo "no deploy run found for $sha" >&2; exit 1; }
    gh run watch "$run" --exit-status

# Get the site's data bundle, the Release named in data/release.txt, into data/processed/static, without building it (--force: also over one built here)
fetch-data *flags: venv
    .venv/bin/python data/export/release.py fetch {{flags}}

# Upload data/processed/static as a new GitHub Release and point data/release.txt at it (commit that file to deploy); refuses one with much less in it than the current Release (--force: publish it anyway)
publish-data *flags: venv
    #!/usr/bin/env bash
    set -euo pipefail
    test -f data/processed/static/stages.json || { echo "run 'just export-static' first" >&2; exit 1; }
    if [ -e data/processed/static/personal ]; then echo "personal data in the bundle: refusing" >&2; exit 1; fi
    .venv/bin/python data/export/release.py check {{flags}}
    .venv/bin/python data/export/freshness.py
    tag="data-$(date +%Y%m%d-%H%M)"
    archive="$(mktemp -d)/walter-data.tar.gz"
    tar -czf "$archive" --exclude=./.release -C data/processed/static .
    gh release create "$tag" "$archive" --title "Data $tag" \
        --notes "Static data bundle for the site (public Swiss data only: SchweizMobil, swissTLM3D). See data/export/export_static.py."
    .venv/bin/python data/export/release.py published "$tag" "$archive"
    echo "Published $tag. Commit data/release.txt and push to main to deploy it."

# Tests: the app (vitest; the router comparison runs when the bundle exists), the QA, performance and recording runners (node --test) and the data scripts (pytest)
test: venv
    cd web && npm test
    node --test 'qa/runner/*.test.mjs' 'perf/runner/*.test.mjs' 'media/scripts/shared/*.test.mjs'
    .venv/bin/python -m pytest -q data experimental android

# Test cases run by AI agents in headless Chrome: just qa [desktop|mobile|all] [SF-01 | SF | words of a title] [--for 30m] [--html]
# (regressions first, then new or changed cases, then the least recently run; --for: at most that long)
qa target="all" *name:
    node qa/runner/run.mjs {{target}} {{name}}

# Each test case's last verdict and how it's gone (qa/.runs/qa.db): just qa-status [desktop|mobile|all] [name]
qa-status target="all" *name:
    node qa/runner/run.mjs status {{target}} {{name}}

# The QA results in the browser, read only, on http://127.0.0.1:8097/: what fails and since when, each case, every
# run, the one going on as it goes: just qa-ui [--port 8098]
qa-ui *args:
    node qa/ui/server.mjs --open {{args}}

# Performance, measured the same way each time and compared with the last run (perf/.runs/): load, long frames,
# heap, fps idle and moving, bundle size. just perf [local|live] [desktop|mobile] [--runs 3] [--trace] [scenario …]
# (--trace: also records each scenario for Perfetto)
perf *args:
    node perf/runner/run.mjs {{args}}

# The performance results in the browser, read only, on http://127.0.0.1:8096/: where it stands, each number over the
# runs, any two runs compared, the traces: just perf-ui [--port 8095]
perf-ui *args:
    node perf/ui/server.mjs --open {{args}}

# Lint the app and the data scripts
lint: venv
    .venv/bin/ruff check data experimental/travel experimental/export
    .venv/bin/ruff format --check data experimental/travel experimental/export
    cd web && npx tsc -b && npm run lint

# Type-check the data scripts with pyrefly
typecheck: venv
    .venv/bin/pyrefly check

# Webcams found by crawling (OSM, SchweizMobil, the places' websites, foto-webcam.eu's and Panomax's lists, a data/webcam/manual.csv if any) → data/webcam/results:
# just webcams [--only osm,schweizmobil,sites,networks,manual] [--refresh]
webcams *args: venv
    .venv/bin/python data/webcam/crawl.py {{args}}

# The webcam crawl's database in the browser, read only, on http://127.0.0.1:8095/: just webcams-ui [--port 8096]
webcams-ui *args: venv
    .venv/bin/python data/webcam/ui/server.py --open {{args}}

# Each viewpoint's view, score and the zoom it shows from, out of what `just export-static` left → data/viewpoint/raw/viewpoints.db and the bundle's places/viewpoints.geojson
viewpoints: venv
    .venv/bin/python data/viewpoint/viewpoints.py

# How good the views along each hike are, 0 to 100, for the sorts Panorama and Best for this day → the bundle's panorama.json (about a minute)
panorama: venv
    .venv/bin/python data/viewpoint/panorama.py

# The viewpoints' database in the browser, read only, on http://127.0.0.1:8096/: just viewpoints-ui [--port 8097]
viewpoints-ui *args: venv
    .venv/bin/python data/viewpoint/ui/viewpoints_server.py --open {{args}}

# Load SchweizMobil routes + stages into PostGIS (needs data/ref/wanderland_2056.gpkg)
load-schweizmobil: venv db-up
    .venv/bin/python data/preprocessing/load_schweizmobil.py

# Load the snowshoe and winter hiking trails (geo.admin, downloaded into data/ref when missing) as one-stage routes
load-winter: venv db-up
    .venv/bin/python data/preprocessing/load_winter.py

# Download the swissTLM3D roads/paths and lifts (~530 MB; only TLM_STRASSE and TLM_UEBRIGE_BAHN from the national zip)
download-tlm: venv
    .venv/bin/python data/preprocessing/download_tlm_strassen.py

# Load the swissTLM3D hiking trails as a routing graph, for drawing planned hikes (needs `just download-tlm`)
load-trails: venv db-up
    .venv/bin/python data/preprocessing/load_trails.py

# Load cable cars, gondolas, chairlifts and lifts for the "Lifts" layer (needs `just download-tlm`)
load-lifts: venv db-up
    .venv/bin/python data/preprocessing/load_lifts.py

# Load my detected hikes (experimental/processed/walks.geojson from detect_hikes.py); personal, not used by the app
load-hikes: venv _personal-tables
    .venv/bin/python experimental/ingest/load_hikes.py

# Trim the Swiss GTFS feed and build the OpenTripPlanner graph (inputs: see experimental/travel/README.md)
otp-build:
    python3 -I experimental/travel/trim_gtfs.py
    cp experimental/travel/build-config.json experimental/travel/router-config.json data/ref/otp/graph/
    {{otp_compose}} run --rm otp --build --save

# Serve the OTP graph on http://localhost:8090
otp:
    {{otp_compose}} up -d otp
    @just _wait-for http://localhost:8090/otp/ 300

# Stop OTP (it holds ~6 GB of RAM)
otp-stop:
    {{otp_compose}} stop otp

# Public transport times home <-> every stage; personal, not used by the app (needs `just otp`); optional stage ids
travel-times *stages: venv _personal-tables
    .venv/bin/python experimental/travel/travel_times.py {{stages}}

# My hikes and travel times from the build database to experimental/processed/ (git-ignored); not used by the app
export-personal: venv _personal-tables
    .venv/bin/python experimental/export/export_personal.py

# The personal tables (experimental/schema.sql), beside the app's in the build database
_personal-tables: db-up
    {{compose}} exec -T db psql -U walter -q -v ON_ERROR_STOP=1 -c "SET client_min_messages = warning" -f - < experimental/schema.sql

_wait-for url timeout:
    #!/usr/bin/env bash
    for _ in $(seq {{timeout}}); do
        curl -fsS -o /dev/null "{{url}}" && exit 0
        sleep 1
    done
    echo "timed out waiting for {{url}}" >&2
    exit 1
