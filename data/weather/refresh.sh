#!/usr/bin/env bash
# The deploy's fog, snow, wind and clouds (refresh.py), without waiting for MeteoSwiss when it's down: a deploy goes on
# with those made last, of KEPT_DIR, when its catalogue doesn't answer or they aren't made in time.
#
# Usage: data/weather/refresh.sh KEPT_DIR SITE_DIR
#
# A shell script: the Action's cache keeps the forecasts by the .py files here, so a change to this one keeps them.
set -euo pipefail
kept="$1" site="$2"
catalogue="${WALTER_CATALOGUE:-https://data.geo.admin.ch/api/stac/v1/collections/ch.meteoschweiz.ogd-forecasting-icon-ch1}"
limit="${WALTER_REFRESH_LIMIT:-20m}" # making all of them takes up to 14 minutes
here="$(dirname "$0")"

use_kept() {
    for kind in fog snow wind clouds; do
        if [ -s "$kept/$kind/index.json" ]; then
            rm -rf "${site:?}/$kind"
            cp -R "$kept/$kind" "$site/$kind"
            echo "::warning::$1: the site keeps the last $kind made"
        else
            echo "::warning::$1: the site keeps the $kind from the Release, if any"
        fi
    done
}

for try in 1 2 3; do
    if curl -fsS -m 15 -o /dev/null "$catalogue"; then
        status=0
        timeout -k 10 "$limit" "${PYTHON:-python}" "$here/refresh.py" "$kept" "$site" || status=$?
        if [ "$status" = 124 ] || [ "$status" = 137 ]; then
            rm -rf "$kept"/.??* # what a script had half made
            use_kept "The forecasts weren't made in $limit"
            [ -z "${GITHUB_OUTPUT:-}" ] || echo "made=true" >> "$GITHUB_OUTPUT" # those made before that are kept
            exit 0
        fi
        exit "$status"
    fi
    [ "$try" = 3 ] || sleep "${WALTER_WAIT:-10}"
done
use_kept "MeteoSwiss's catalogue doesn't answer"
