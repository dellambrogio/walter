#!/usr/bin/env bash
# Puts the weather made last (the Action's cache, a folder per kind) in the site, over the Release's copies. A kind that
# isn't there, or was left half made, keeps the Release's, if any.
#
# Usage: data/weather/add_to_site.sh KEPT_DIR SITE_DIR
set -euo pipefail
kept="$1" site="$2"

for kind in fog snow wind clouds forecast avalanches accidents ways; do
    main=index.json
    [ "$kind" != forecast ] || main=daily.json
    if [ -s "$kept/$kind/$main" ]; then
        rm -rf "${site:?}/$kind"
        cp -R "$kept/$kind" "$site/$kind"
        echo "$kind: the one made last"
    else
        echo "::warning::No $kind made: the site keeps the one from the Release, if any"
    fi
done
