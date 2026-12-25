"""Export the static data bundle the client-only app reads (GitHub Pages), and optionally the personal one.

Usage: .venv/bin/python data/export/export_static.py [--personal]   (or `just export-static [--personal]`)

Needs the build database (`just db-up`, loaded with the data/preprocessing scripts) and Docker (martin-cp and
go-pmtiles build the stage tiles). Writes:

- data/processed/static/   public Swiss data only; `just publish-data` uploads it as a GitHub Release
    stages.json            every stage, for the list, filters and map (what /api/stages returned, without
                           the travel fields), plus both ends in LV95, the nearest MeteoSwiss point and
                           the canton (cantons.py)
    stages/{id}.json       one stage (what /api/stages/{id} returned), plus its line for the photo search and
                           its legs not walked (stage_legs.py)
    routes.json            every route with its stages (what /api/routes/{nr} returned)
    lifts.geojson          cable cars and lifts with heights, and a link: website or timetable (lift_links.py)
    stages.pmtiles         the stage lines as vector tiles (what Martin served)
    trail_lines.pmtiles    the hiking trails' lines as vector tiles, for the map
    trails/                the hiking trail graph for routing in the browser (graph_tiles.py)
    streets/               the other paths and roads, for the ends of a hike off the trails (graph_tiles.py)
    myswitzerland.json     stage descriptions and credited photos (myswitzerland.py; needs the API key)
    sac_huts.geojson       the Swiss Alpine Club's huts and bivouacs, from OpenStreetMap (sac_huts.py)
    places/                mountain huts, drinking water, viewpoints, picnic sites, shelters, hotels, guest
                           houses, campsites, bike rental, ski rental, swimming, sights, toilets
                           (osm_places.py), mountain restaurants (mountain_restaurants.py)
    sports/                cross-country ski trails and sledge runs (osm_sports.py)
    winter_trails.json     the ski trails and sledge runs as whole trails, one row each (winter_trails.py;
                           heights from swissALTI3D, swissalti.py)
    winter_trails/{id}.json  one trail in full: its line, facts and profile
    xc_centres.json        cross-country centres, from MySwitzerland's routes and OSM (xc_centres.py)
    xc_routes.json         the ski trails on SchweizMobil's cross-country routes, for their status
    peaks.json             named peaks with a height, Switzerland and a band around it (osm_peaks.py)
    stops.json             the public transport stops and what serves them, from FOT (bav_stops.py)
    freshness.json         how fresh each kind of data is, for the Data dialog (freshness.py)
    ATTRIBUTION.md
- data/processed/personal/  with --personal only: personal data, never published (git-ignored)
    hikes.geojson          my hikes from the Google Timeline (my_hike, from detect_hikes.py + load_hikes.py)
    travel.json            public transport from my start station per stage (sm_stage_travel, OTP)
"""

import csv
import datetime as dt
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import psycopg
import shapely

sys.path.insert(0, str(Path(__file__).parent))
import bav_stops  # noqa: E402
import cantons  # noqa: E402
import freshness  # noqa: E402
import graph_tiles  # noqa: E402
import lift_links  # noqa: E402
import mountain_restaurants  # noqa: E402
import myswitzerland  # noqa: E402
import osm_peaks  # noqa: E402
import osm_places  # noqa: E402
import osm_sports  # noqa: E402
import sac_huts  # noqa: E402
import stage_legs  # noqa: E402
import xc_centres  # noqa: E402

DB = os.environ.get("WALTER_DB", "postgresql://walter:walter@localhost:5432/walter")
DOCKER_DB = os.environ.get("WALTER_DOCKER_DB", "postgresql://walter:walter@db:5432/walter")
DOCKER_NETWORK = os.environ.get("WALTER_DOCKER_NETWORK", "walter_default")
ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "data/processed/static"
PERSONAL = ROOT / "data/processed/personal"
MARTIN = "ghcr.io/maplibre/martin:1.16.1"
PMTILES = "protomaps/go-pmtiles:v1.31.2"
SWISS_BBOX = "5.9,45.8,10.6,47.9"

# English, so the SchweizMobil app opens it on a phone: the app reads the page's language from the link and
# knows only its own languages' names (every install knows "hiking-in-switzerland", only German ones
# "wanderland"); it gives a /de/wanderland/... link back to the browser when it doesn't know the name
SCHWEIZMOBIL = "https://schweizmobil.ch/en/hiking-in-switzerland"
WINTER = ("snowshoe", "winter")  # the levels of the snowshoe and winter hiking trails (load_winter.py)
METEO_POINTS = (
    "https://data.geo.admin.ch/ch.meteoschweiz.ogd-local-forecasting/ogd-local-forecasting_meta_point.csv"
)
USER_AGENT = "Walter/0.1 (hiking map data export)"
SWISS = ZoneInfo("Europe/Zurich")
PHOTO_PIECE_M = 4000  # one Commons geosearch box per piece of the stage
PHOTO_PAD_M = 500  # boxes padded by the photo distance limit
LINE_TOLERANCE_M = 5  # stage line simplification for the photo distances

ATTRIBUTION = """# Data sources

- Stages and routes: SchweizMobil (`ch.astra.wanderland`) via geo.admin.ch, © FEDRO / SchweizMobil.
- Snowshoe and winter hiking trails: SchweizMobil and the cantons (`ch.astra.schneeschuhwanderwege`,
  `ch.astra.winterwanderwege`) via geo.admin.ch, © FEDRO / SchweizMobil.
- Hiking trails and lifts: swissTLM3D, © swisstopo (open government data).
- Mountain restaurants: swissNAMES3D, © swisstopo (open government data); their opening hours, websites and
  descriptions: © OpenStreetMap contributors, ODbL.
- Heights of the ski trails and sledge runs: swissALTI3D, © swisstopo (open government data).
- Weather: MeteoSwiss local forecasts (open data), source: MeteoSwiss. Wind and gusts: MeteoSwiss
  ICON-CH1-EPS and ICON-CH2-EPS forecasts (open data), source: MeteoSwiss.
- Stage descriptions: SchweizMobil via Switzerland Tourism's open data (opendata.myswitzerland.io),
  CC BY-SA 4.0; stage photos there: © their copyright holder, as credited with each photo.
- Cross-country routes (the centres' starts, the routes a ski trail is on): SchweizMobil via Switzerland
  Tourism's open data (opendata.myswitzerland.io), CC BY-SA 4.0.
- SAC huts, places (huts, water, viewpoints, picnic sites, shelters, accommodation, bike and ski rental,
  swimming, sights, toilets), cross-country ski trails and centres, sledge runs, peaks, lift websites:
  OpenStreetMap (Overpass API), © OpenStreetMap contributors, ODbL; Wikidata (CC0).
- Lift timetables, and the stations the ski trails are named after: the Swiss public transport timetable
  (opentransportdata.swiss GTFS).
- Cantons (the results list's Group by): swissBOUNDARIES3D, © swisstopo (open government data).
- Public transport stops: öV-Haltestellen Bundesamt für Verkehr BAV (FOT, open data via data.geo.admin.ch).
"""


def route_url(route: dict[str, Any]) -> str | None:
    """Its schweizmobil.ch page: given for a winter trail (none for a cantonal one), else Wanderland's."""
    if route["level"] in WINTER:
        return route["url"]
    return f"{SCHWEIZMOBIL}/route-{route['nr']}"


def stage_url(route: dict[str, Any], nr: int) -> str | None:
    url = route_url(route)
    return url if nr == 0 or url is None else f"{url}/stage-{nr}"


def route_number(route: dict[str, Any]) -> str | None:
    """The number to show: the route nr in summer; a winter trail's own number, if it has one."""
    return route["number"] if route["level"] in WINTER else route["nr"]


def write_json(path: Path, value: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def rows(cur: psycopg.Cursor, sql: str, params: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    cur.execute(sql, params)  # pyrefly: ignore[bad-argument-type]
    names = [d.name for d in cur.description or []]
    return [dict(zip(names, r, strict=True)) for r in cur.fetchall()]


def load_meteo_points(cur: psycopg.Cursor) -> None:
    """The MeteoSwiss forecast points into a temporary table, for the nearest point per stage."""
    request = urllib.request.Request(METEO_POINTS, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=60) as response:
        content = response.read().decode("latin-1")
    cur.execute(
        "CREATE TEMP TABLE meteo_tmp (kind int, point_id int, height_m int, geom geometry(Point, 2056))"
    )
    with cur.copy("COPY meteo_tmp (kind, point_id, height_m, geom) FROM STDIN") as copy:
        for r in csv.DictReader(io.StringIO(content), delimiter=";"):
            x, y = float(r["point_coordinates_lv95_east"]), float(r["point_coordinates_lv95_north"])
            copy.write_row(
                (
                    int(r["point_type_id"]),
                    int(r["point_id"]),
                    round(float(r["point_height_masl"])),
                    f"SRID=2056;POINT({x} {y})",
                )
            )
    cur.execute("CREATE INDEX ON meteo_tmp USING gist (geom)")
    cur.execute("ANALYZE meteo_tmp")


def stage_list(cur: psycopg.Cursor) -> list[dict[str, Any]]:
    """Everything the filters and the results list need (no geometry: the map has the tiles)."""
    out = []
    for r in rows(
        cur,
        """
        SELECT s.id, s.nr, s.from_name, s.to_name, s.km, s.time_h, s.route_nr, s.route_name, s.level,
               s.ascent, s.descent, s.fitness, s.technique, b.*,
               round(ST_X(ST_StartPoint(s.geom))) AS x1, round(ST_Y(ST_StartPoint(s.geom))) AS y1,
               round(ST_X(ST_EndPoint(s.geom))) AS x2, round(ST_Y(ST_EndPoint(s.geom))) AS y2,
               p.kind AS wx_kind, p.point_id AS wx_point,
               (SELECT max(e::float) FROM jsonb_array_elements_text(pr.elevations) e) AS top_m,
               (SELECT min(e::float) FROM jsonb_array_elements_text(pr.elevations) e) AS low_m
        FROM sm_stage s
        JOIN sm_stage_profile pr ON pr.stage_id = s.id
        CROSS JOIN LATERAL (
            SELECT ST_XMin(env) AS bw, ST_YMin(env) AS bs, ST_XMax(env) AS be, ST_YMax(env) AS bn
            FROM ST_Transform(ST_Envelope(s.geom), 4326) env
        ) b
        CROSS JOIN LATERAL (
            SELECT kind, point_id FROM meteo_tmp m ORDER BY m.geom <-> s.geom LIMIT 1
        ) p
        ORDER BY s.route_nr, s.nr
        """,
    ):
        out.append(
            {
                **{k: r[k] for k in ("id", "nr", "from_name", "to_name", "km", "time_h", "route_nr")},
                **{k: r[k] for k in ("route_name", "level", "ascent", "descent", "fitness", "technique")},
                "bbox": [round(r[k], 5) for k in ("bw", "bs", "be", "bn")],
                "ends": [[int(r["x1"]), int(r["y1"])], [int(r["x2"]), int(r["y2"])]],
                "wx": {
                    "kind": r["wx_kind"],
                    "point": r["wx_point"],
                    "top_m": round(r["top_m"]),
                    "low_m": round(r["low_m"]),
                },
            }
        )
    return out


def stage_details(cur: psycopg.Cursor) -> dict[str, dict[str, Any]]:
    routes = {r["nr"]: r for r in rows(cur, "SELECT nr, name, level, stage_count, number, url FROM sm_route")}
    refs = {
        (r["route_nr"], r["nr"]): {k: r[k] for k in ("id", "nr", "from_name", "to_name")}
        for r in rows(cur, "SELECT id, route_nr, nr, from_name, to_name FROM sm_stage")
    }
    details = {}
    segments = stage_legs.segments(ROOT / stage_legs.SRC)
    for r in rows(
        cur,
        """
        SELECT s.id, s.nr, s.route_nr, s.from_name, s.to_name, s.km, s.ascent, s.descent, s.time_h,
               s.time_back_h, s.fitness, s.technique, pr.step_m, pr.elevations, b.*,
               ST_X(ST_Transform(ST_StartPoint(s.geom), 4326)) AS start_x,
               ST_Y(ST_Transform(ST_StartPoint(s.geom), 4326)) AS start_y,
               ST_X(ST_Transform(ST_EndPoint(s.geom), 4326)) AS end_x,
               ST_Y(ST_Transform(ST_EndPoint(s.geom), 4326)) AS end_y,
               ST_AsGeoJSON(ST_Simplify(s.geom, %(tolerance)s), 0) AS line,
               ST_AsBinary(ST_Force2D(s.geom)) AS geom,
               (SELECT json_agg(json_build_array(
                    round(ST_YMax(bx)::numeric, 5), round(ST_XMin(bx)::numeric, 5),
                    round(ST_YMin(bx)::numeric, 5), round(ST_XMax(bx)::numeric, 5)) ORDER BY i)
                FROM generate_series(0, greatest(1, round(ST_Length(s.geom) / %(piece)s))::int - 1) AS i,
                     ST_Transform(ST_Expand(ST_Envelope(ST_LineSubstring(s.geom,
                         i::float / greatest(1, round(ST_Length(s.geom) / %(piece)s)),
                         (i + 1)::float / greatest(1, round(ST_Length(s.geom) / %(piece)s)))),
                         %(pad)s), 4326) AS bx
               ) AS photo_boxes
        FROM sm_stage s
        JOIN sm_stage_profile pr ON pr.stage_id = s.id
        CROSS JOIN LATERAL (
            SELECT ST_XMin(env) AS bw, ST_YMin(env) AS bs, ST_XMax(env) AS be, ST_YMax(env) AS bn
            FROM ST_Transform(ST_Envelope(s.geom), 4326) env
        ) b
        """,
        {"tolerance": LINE_TOLERANCE_M, "piece": PHOTO_PIECE_M, "pad": PHOTO_PAD_M},
    ):
        route = routes[r["route_nr"]]
        details[r["id"]] = {
            **{k: r[k] for k in ("id", "nr", "from_name", "to_name", "km", "ascent", "descent", "time_h")},
            **{k: r[k] for k in ("time_back_h", "fitness", "technique")},
            "url": stage_url(route, r["nr"]),
            "route": {
                "nr": route["nr"],
                "number": route_number(route),
                "name": route["name"],
                "level": route["level"],
                "stage_count": route["stage_count"],
                "url": route_url(route),
            },
            "prev": refs.get((r["route_nr"], r["nr"] - 1)),
            "next": refs.get((r["route_nr"], r["nr"] + 1)),
            "bbox": [r["bw"], r["bs"], r["be"], r["bn"]],
            "start": [r["start_x"], r["start_y"]],
            "end": [r["end_x"], r["end_y"]],
            "profile": {"step_m": r["step_m"], "elevations": r["elevations"]},
            "legs": stage_legs.legs(shapely.from_wkb(bytes(r["geom"])), segments),  # not walked
            "travel": [],
            "line": json.loads(r["line"])["coordinates"],  # LV95 metres, simplified
            "photo_boxes": [[float(v) for v in box] for box in r["photo_boxes"]],  # north, west, south, east
        }
    return details


def route_details(cur: psycopg.Cursor) -> dict[str, dict[str, Any]]:
    stages: dict[str, list[dict[str, Any]]] = {}
    for s in rows(cur, "SELECT id, nr, from_name, to_name, km, time_h, route_nr FROM sm_stage ORDER BY nr"):
        stages.setdefault(s.pop("route_nr"), []).append(s)
    out = {}
    for r in rows(
        cur,
        """
        SELECT r.nr, r.name, r.level, r.from_name, r.to_name, r.km, r.ascent, r.descent, r.fitness,
               r.technique, r.number, r.url,
               ST_XMin(b) AS w, ST_YMin(b) AS s, ST_XMax(b) AS e, ST_YMax(b) AS n
        FROM sm_route r
        CROSS JOIN LATERAL (
            SELECT ST_Transform(ST_Envelope(ST_SetSRID(ST_Extent(geom), 2056)), 4326) AS b
            FROM sm_stage WHERE route_nr = r.nr
        ) x
        ORDER BY r.nr
        """,
    ):
        nr = r["nr"]
        out[nr] = {
            **{k: r[k] for k in ("nr", "name", "level", "from_name", "to_name", "km", "ascent", "descent")},
            **{k: r[k] for k in ("fitness", "technique")},
            "number": route_number(r),
            "url": route_url(r),
            "bbox": [r["w"], r["s"], r["e"], r["n"]],
            "stages": stages.get(nr, []),
        }
    return out


def lifts(cur: psycopg.Cursor) -> dict[str, Any]:
    features = [
        {
            "type": "Feature",
            "geometry": json.loads(r["geometry"]),
            "properties": {
                "id": r["id"],
                "kind": r["kind"],
                "name": r["name"],
                "bottom_m": round(r["bottom"]),
                "top_m": round(r["top"]),
                "length_m": round(r["length"]),
            },
        }
        for r in rows(
            cur,
            """
            SELECT id, kind, name, ST_AsGeoJSON(ST_Transform(geom, 4326), 6) AS geometry,
                   least(ST_Z(ST_StartPoint(geom)), ST_Z(ST_EndPoint(geom))) AS bottom,
                   greatest(ST_Z(ST_StartPoint(geom)), ST_Z(ST_EndPoint(geom))) AS top,
                   ST_Length(geom) AS length
            FROM lift ORDER BY id
            """,
        )
    ]
    return {"type": "FeatureCollection", "features": features}


def trail_lines(cur: psycopg.Cursor) -> None:
    """trail_line from the graph's hiking network, joined between junctions: tiles 2 to 5 times smaller."""
    cur.execute("TRUNCATE trail_line")
    cur.execute(
        "INSERT INTO trail_line (kind, geom)"
        " SELECT kind, (ST_Dump(ST_LineMerge(ST_Collect(ST_Force2D(geom))))).geom FROM trail_edge"
        " WHERE kind IN ('Wanderweg', 'Bergwanderweg', 'Alpinwanderweg') GROUP BY kind"
    )
    if not cur.rowcount:
        raise SystemExit("No hiking trails in the build database: run `just load-trails` first")
    cur.execute("ANALYZE trail_line")


def vector_tiles(table: str, file: Path, min_zoom: int, max_zoom: int) -> None:
    """A table of martin.yaml as PMTiles: martin-cp to MBTiles, then go-pmtiles."""
    config = Path(__file__).parent / "martin.yaml"
    with tempfile.TemporaryDirectory() as tmp:
        user = f"{os.getuid()}:{os.getgid()}"
        docker = ["docker", "run", "--rm", "-u", user, "-v", f"{tmp}:/out"]
        subprocess.run(
            [
                *docker,
                "--network",
                DOCKER_NETWORK,
                "-v",
                f"{config}:/config/martin.yaml:ro",
                "-e",
                f"DATABASE_URL={DOCKER_DB}",
                "--entrypoint",
                "martin-cp",
                MARTIN,
                "--config",
                "/config/martin.yaml",
                "--source",
                table,
                "--output-file",
                "/out/tiles.mbtiles",
                "--mbtiles-type",
                "flat",
                "--bbox",
                SWISS_BBOX,
                "--min-zoom",
                str(min_zoom),
                "--max-zoom",
                str(max_zoom),
                "--concurrency",
                "8",
            ],
            check=True,
            capture_output=True,
        )
        subprocess.run(
            [*docker, PMTILES, "convert", "/out/tiles.mbtiles", "/out/tiles.pmtiles"],
            check=True,
            capture_output=True,
        )
        shutil.copy(Path(tmp) / "tiles.pmtiles", file)


# Written into the bundle by their own scripts, not rebuilt here: the fog (data/weather/fog.py, `just fog`),
# the model's snow depth (data/weather/snow.py, `just snow`), the wind (data/weather/wind.py, `just wind`),
# the rain, snowfall and clouds (data/weather/clouds.py, `just clouds`), the crawled webcams (`just webcams`)
KEEP = ["fog", "snow", "wind", "clouds", "webcams.geojson"]


def export_static() -> None:
    if STATIC.exists():
        # Parts of the bundle written by their own scripts survive the rebuild (moved aside, then back)
        kept = Path(tempfile.mkdtemp(prefix=".kept-", dir=STATIC.parent))
        for name in KEEP:
            if (STATIC / name).exists():
                (STATIC / name).replace(kept / name)
        shutil.rmtree(STATIC)
        kept.replace(STATIC)
    STATIC.mkdir(parents=True, exist_ok=True)
    with psycopg.connect(DB) as conn, conn.cursor() as cur:
        load_meteo_points(cur)
        stages = cantons.add(stage_list(cur))
        write_json(STATIC / "stages.json", stages)
        for stage_id, detail in stage_details(cur).items():
            write_json(STATIC / "stages" / f"{stage_id}.json", detail)
        write_json(STATIC / "routes.json", route_details(cur))
        write_json(STATIC / "lifts.geojson", lift_links.add(lifts(cur)))
        trail_lines(cur)
    stats = graph_tiles.write(DB, STATIC)
    vector_tiles("sm_stage", STATIC / "stages.pmtiles", 0, 14)
    # From the zoom the map shows them; past 13 it enlarges these, still right to about a metre
    vector_tiles("trail_line", STATIC / "trail_lines.pmtiles", 11, 13)
    myswitzerland.write(STATIC)
    sac_huts.write(STATIC)
    osm_places.write(STATIC)
    mountain_restaurants.write(STATIC)
    osm_sports.write(STATIC)
    xc_centres.write(STATIC)  # after the ski trails, with the webcams kept
    osm_peaks.write(STATIC)
    bav_stops.write(STATIC)
    (STATIC / "ATTRIBUTION.md").write_text(ATTRIBUTION, encoding="utf-8")
    freshness.main()
    total = sum(f.stat().st_size for f in STATIC.rglob("*") if f.is_file())
    trails, streets = stats["trails"], stats["streets"]
    print(
        f"{len(stages)} stages, {trails['tiles']} trail tiles ({trails['gzip_bytes'] / 1e6:.1f} MB),"
        f" {streets['tiles']} street tiles ({streets['gzip_bytes'] / 1e6:.1f} MB),"
        f" {total / 1e6:.1f} MB in all -> {STATIC.relative_to(ROOT)}"
    )


def hours(start: dt.datetime, end: dt.datetime) -> float:
    return round((end - start).total_seconds() / 3600, 2)


def trip(
    depart: dt.datetime | None, arrive: dt.datetime | None, transfers: int | None, legs: object
) -> dict[str, Any] | None:
    if depart is None or arrive is None or transfers is None or legs is None:
        return None
    return {
        "depart": depart.astimezone(SWISS).isoformat(),
        "arrive": arrive.astimezone(SWISS).isoformat(),
        "transfers": transfers,
        "legs": legs,
    }


def export_personal() -> None:
    """My hikes and my travel times: personal, for `just dev` only, never part of the published bundle."""
    PERSONAL.mkdir(parents=True, exist_ok=True)
    with psycopg.connect(DB) as conn, conn.cursor() as cur:
        hikes = [
            {
                "type": "Feature",
                "geometry": json.loads(r["geometry"]),
                "properties": {
                    "id": r["id"],
                    "date": r["date"].isoformat(),
                    "certain": r["kind"] == "hike",
                    "km": r["km"],
                    "hours": r["hours"],
                    "gain_m": r["gain_m"],
                    "top_m": r["top_m"],
                },
            }
            for r in rows(
                cur,
                "SELECT id, date, kind, km, hours, gain_m, top_m,"
                " ST_AsGeoJSON(ST_Transform(geom, 4326), 6) AS geometry FROM my_hike ORDER BY date",
            )
        ]
        write_json(PERSONAL / "hikes.geojson", {"type": "FeatureCollection", "features": hikes})

        travel: dict[str, list[dict[str, Any]]] = {}
        for t in rows(cur, "SELECT * FROM sm_stage_travel ORDER BY stage_id, date"):
            out = trip(t["out_depart"], t["out_arrive"], t["out_transfers"], t["out_legs"])
            back = trip(t["back_depart"], t["back_arrive"], t["back_transfers"], t["back_legs"])
            travel_h = day_h = None
            if out and back:
                travel_h = max(
                    hours(t["out_depart"], t["out_arrive"]), hours(t["back_depart"], t["back_arrive"])
                )
                day_h = hours(t["out_depart"], t["back_arrive"])
            travel.setdefault(t["stage_id"], []).append(
                {
                    "day": t["day"],
                    "date": t["date"].isoformat(),
                    "out": out,
                    "back": back,
                    "travel_h": travel_h,
                    "day_h": day_h,
                }
            )
        write_json(PERSONAL / "travel.json", travel)
    print(f"{len(hikes)} hikes, travel for {len(travel)} stages -> {PERSONAL.relative_to(ROOT)} (personal)")


if __name__ == "__main__":
    export_static()
    if "--personal" in sys.argv[1:]:
        export_personal()
