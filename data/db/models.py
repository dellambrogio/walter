"""Tables of the build database (PostGIS) the data pipeline loads and export_static.py reads."""

import datetime as dt
from typing import Any

from geoalchemy2 import Geometry, WKBElement
from sqlalchemy import DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


# SchweizMobil (Wanderland) data, loaded by data/preprocessing/load_schweizmobil.py.
# Geometry in LV95 (EPSG:2056) so lengths are in metres; the export reprojects for the site.


class SmRoute(Base):
    __tablename__ = "sm_route"

    nr: Mapped[str] = mapped_column(primary_key=True)  # NrR, unique across levels
    name: Mapped[str]
    level: Mapped[str]  # national / regional / local / handicap (barrier-free)
    from_name: Mapped[str]
    to_name: Mapped[str]
    km: Mapped[int]
    ascent: Mapped[int]
    descent: Mapped[int]
    fitness: Mapped[str]  # easy / medium / difficult
    technique: Mapped[str]
    stage_count: Mapped[int]


class SmStage(Base):
    """One hike: a stage (Etappe) of a route. Exported as vector tiles (data/export/martin.yaml)."""

    __tablename__ = "sm_stage"

    id: Mapped[str] = mapped_column(primary_key=True)  # "{NrR}.{NrEtappe:02}", same as geo.admin featureId
    route_nr: Mapped[str] = mapped_column(ForeignKey("sm_route.nr", ondelete="CASCADE"), index=True)
    nr: Mapped[int]  # 0 = single-stage route
    level: Mapped[str]  # copied from the route for tile styling
    route_name: Mapped[str]
    from_name: Mapped[str]
    to_name: Mapped[str]
    km: Mapped[int]  # official distance
    ascent: Mapped[int]
    descent: Mapped[int]
    time_h: Mapped[float]  # from -> to
    time_back_h: Mapped[float]  # to -> from
    fitness: Mapped[str]
    technique: Mapped[str]
    geom: Mapped[WKBElement] = mapped_column(
        Geometry("LINESTRING", srid=2056, spatial_index=True), nullable=False
    )


class SmStageProfile(Base):
    """Elevation along the stage, from the swissTLM3D heights in the geometry, resampled every step_m."""

    __tablename__ = "sm_stage_profile"

    stage_id: Mapped[str] = mapped_column(ForeignKey("sm_stage.id", ondelete="CASCADE"), primary_key=True)
    step_m: Mapped[int]
    elevations: Mapped[list[int]] = mapped_column(JSONB)


class SmStageTravel(Base):
    """Public transport from the start station to the stage start and back, on one reference day.

    Computed offline with OpenTripPlanner by data/preprocessing/travel_times.py. One station for now
    (config.local.json `travel.from_station`); becomes a per-user setting with accounts.
    """

    __tablename__ = "sm_stage_travel"

    stage_id: Mapped[str] = mapped_column(ForeignKey("sm_stage.id", ondelete="CASCADE"), primary_key=True)
    day: Mapped[str] = mapped_column(primary_key=True)  # sat / sun
    date: Mapped[dt.date]  # reference date in the timetable
    # None when there is no connection (e.g. no bus that day, or none back after the hike)
    out_depart: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True))
    out_arrive: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True))
    out_transfers: Mapped[int | None]
    out_legs: Mapped[list[dict[str, Any]] | None] = mapped_column(JSONB)
    back_depart: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True))
    back_arrive: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True))
    back_transfers: Mapped[int | None]
    back_legs: Mapped[list[dict[str, Any]] | None] = mapped_column(JSONB)


class MyHike(Base):
    """A hike detected in my Google Timeline (data/ingest/detect_hikes.py), loaded by load_hikes.py.

    Personal data: only in the local personal bundle (export_static.py --personal), never published.
    """

    __tablename__ = "my_hike"

    id: Mapped[int] = mapped_column(primary_key=True)
    date: Mapped[dt.date] = mapped_column(index=True)
    start: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True))
    end: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True))
    kind: Mapped[str]  # hike / hike? (probably, a fast leg) / hike_abroad?
    km: Mapped[float]
    hours: Mapped[float]  # start to end, breaks included
    walking_hours: Mapped[float]
    gain_m: Mapped[int | None]
    top_m: Mapped[int | None]
    geom: Mapped[WKBElement] = mapped_column(
        Geometry("LINESTRING", srid=2056, spatial_index=True), nullable=False
    )


class Lift(Base):
    """A cable car, gondola, chairlift or lift open to the public, from swissTLM3D (load_lifts.py).

    The Z values are the cable's height at the stations and pylons, so 3D views can hang it in the air.
    """

    __tablename__ = "lift"

    id: Mapped[int] = mapped_column(primary_key=True)
    kind: Mapped[str]  # cable_car / gondola / chairlift / lift
    name: Mapped[str | None]
    geom: Mapped[WKBElement] = mapped_column(
        Geometry("LINESTRINGZ", srid=2056, spatial_index=True), nullable=False
    )


# swissTLM3D hiking trails (Wanderweg / Bergwanderweg / Alpinwanderweg) as a routing graph, loaded by
# data/preprocessing/load_trails.py. Used by pgRouting to snap planned hikes to the trails.


class TrailVertex(Base):
    """A junction or end of the trail network."""

    __tablename__ = "trail_vertex"

    id: Mapped[int] = mapped_column(primary_key=True)
    geom: Mapped[WKBElement] = mapped_column(Geometry("POINT", srid=2056, spatial_index=True), nullable=False)


class TrailEdge(Base):
    """A trail segment between two junctions, with walking times in both directions."""

    __tablename__ = "trail_edge"

    id: Mapped[int] = mapped_column(primary_key=True)
    source: Mapped[int] = mapped_column(index=True)  # trail_vertex.id at the first point
    target: Mapped[int] = mapped_column(index=True)  # ... and at the last
    kind: Mapped[str]  # Wanderweg / Bergwanderweg / Alpinwanderweg
    length_m: Mapped[float]  # horizontal
    ascent_m: Mapped[float]  # walking source -> target
    descent_m: Mapped[float]
    cost_s: Mapped[float]  # walking time source -> target (see trails.hiking_hours)
    reverse_cost_s: Mapped[float]  # target -> source
    geom: Mapped[WKBElement] = mapped_column(
        Geometry("LINESTRINGZ", srid=2056, spatial_index=True), nullable=False
    )
