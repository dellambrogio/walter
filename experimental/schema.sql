-- The personal tables, beside the app's (data/db/schema.sql) in the local build database; nothing the app uses

-- Personal: public transport from my station (travel_times.py, OTP)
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

-- Personal: hikes detected in my Google Timeline (ingest/)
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
