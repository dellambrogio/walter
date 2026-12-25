-- The build database: what the data scripts load and data/export/export_static.py reads.
-- Applied by `just db-up` (safe to run again: everything is IF NOT EXISTS). To change a table, edit it here
-- and rebuild the database (`just nuke`, then reload the data); there are no migrations.

CREATE EXTENSION IF NOT EXISTS postgis;

-- SchweizMobil (Wanderland), data/preprocessing/load_schweizmobil.py, and the snowshoe and winter hiking
-- trails, data/preprocessing/load_winter.py (one stage each). LV95 (EPSG:2056): lengths in metres.
CREATE TABLE IF NOT EXISTS sm_route (
    nr varchar PRIMARY KEY,  -- NrR, unique across levels; winter trails: S / W + their NrR_ID
    name varchar NOT NULL,
    level varchar NOT NULL,  -- national / regional / local / handicap (barrier-free) / snowshoe / winter
    from_name varchar NOT NULL,
    to_name varchar NOT NULL,
    km double precision NOT NULL,
    ascent integer NOT NULL,
    descent integer NOT NULL,
    fitness varchar NOT NULL,  -- easy / medium / difficult
    technique varchar NOT NULL,
    stage_count integer NOT NULL,
    number varchar,  -- the route number to show; NULL: nr (summer), or none (a cantonal winter trail)
    url varchar  -- its page on schweizmobil.ch; NULL: the Wanderland pattern (summer), or none (cantonal)
);

-- One hike: a stage (Etappe) of a route; exported as vector tiles (data/export/martin.yaml)
CREATE TABLE IF NOT EXISTS sm_stage (
    id varchar PRIMARY KEY,  -- "{NrR}.{NrEtappe:02}", same as the geo.admin featureId
    route_nr varchar NOT NULL REFERENCES sm_route (nr) ON DELETE CASCADE,
    nr integer NOT NULL,  -- 0 = single-stage route
    level varchar NOT NULL,
    route_name varchar NOT NULL,
    from_name varchar NOT NULL,
    to_name varchar NOT NULL,
    km double precision NOT NULL,
    ascent integer NOT NULL,
    descent integer NOT NULL,
    time_h double precision NOT NULL,
    time_back_h double precision NOT NULL,
    fitness varchar NOT NULL,
    technique varchar NOT NULL,
    geom geometry(LineString, 2056) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sm_stage_geom ON sm_stage USING gist (geom);
CREATE INDEX IF NOT EXISTS ix_sm_stage_route_nr ON sm_stage (route_nr);

CREATE TABLE IF NOT EXISTS sm_stage_profile (
    stage_id varchar PRIMARY KEY REFERENCES sm_stage (id) ON DELETE CASCADE,
    step_m integer NOT NULL,
    elevations jsonb NOT NULL  -- heights every step_m along the stage
);

-- Personal: public transport from my station (data/preprocessing/travel_times.py, OTP), personal bundle only
CREATE TABLE IF NOT EXISTS sm_stage_travel (
    stage_id varchar NOT NULL REFERENCES sm_stage (id) ON DELETE CASCADE,
    day varchar NOT NULL,  -- sat / sun
    date date NOT NULL,
    out_depart timestamptz,
    out_arrive timestamptz,
    out_transfers integer,
    out_legs jsonb,
    back_depart timestamptz,
    back_arrive timestamptz,
    back_transfers integer,
    back_legs jsonb,
    PRIMARY KEY (stage_id, day)
);

-- Personal: hikes detected in my Google Timeline (experimental/ingest/), personal bundle only
CREATE TABLE IF NOT EXISTS my_hike (
    id serial PRIMARY KEY,
    date date NOT NULL,
    start timestamptz NOT NULL,
    "end" timestamptz NOT NULL,
    kind varchar NOT NULL,  -- hike / hike? (a leg too fast for walking) / hike_abroad?
    km double precision NOT NULL,
    hours double precision NOT NULL,
    walking_hours double precision NOT NULL,
    gain_m integer,
    top_m integer,
    geom geometry(LineString, 2056) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_my_hike_geom ON my_hike USING gist (geom);
CREATE INDEX IF NOT EXISTS ix_my_hike_date ON my_hike (date);

-- Cable cars, gondolas, chairlifts and lifts (swissTLM3D), data/preprocessing/load_lifts.py; Z = cable height
CREATE TABLE IF NOT EXISTS lift (
    id serial PRIMARY KEY,
    kind varchar NOT NULL,  -- cable_car / gondola / chairlift / lift
    name varchar,
    geom geometry(LineStringZ, 2056) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_lift_geom ON lift USING gist (geom);

-- The hiking trails and the other paths and roads one may walk as a graph (swissTLM3D),
-- data/preprocessing/load_trails.py; tiled for the browser router (data/export/graph_tiles.py)
CREATE TABLE IF NOT EXISTS trail_vertex (
    id serial PRIMARY KEY,
    geom geometry(Point, 2056) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_trail_vertex_geom ON trail_vertex USING gist (geom);

CREATE TABLE IF NOT EXISTS trail_edge (
    id serial PRIMARY KEY,
    source integer NOT NULL,
    target integer NOT NULL,
    kind varchar NOT NULL,  -- Wanderweg / Bergwanderweg / Alpinwanderweg (the hiking network), Weg, Strasse
    length_m double precision NOT NULL,
    ascent_m double precision NOT NULL,
    descent_m double precision NOT NULL,
    cost_s double precision NOT NULL,  -- walking time source -> target (DIN 33466)
    reverse_cost_s double precision NOT NULL,
    geom geometry(LineStringZ, 2056) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_trail_edge_geom ON trail_edge USING gist (geom);
CREATE INDEX IF NOT EXISTS ix_trail_edge_source ON trail_edge (source);
CREATE INDEX IF NOT EXISTS ix_trail_edge_target ON trail_edge (target);

-- The hiking network's lines for the map: trail_edge joined between junctions, per category (export_static.py fills it)
CREATE TABLE IF NOT EXISTS trail_line (
    kind varchar NOT NULL,  -- Wanderweg / Bergwanderweg / Alpinwanderweg
    geom geometry(LineString, 2056) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_trail_line_geom ON trail_line USING gist (geom);
