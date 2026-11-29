"""client-only site: drop the tables only the API used, and pgRouting

Planned hikes live in the browser, the weather comes from weather.json, photos are cached in the browser,
and routing runs in the browser on trail tiles (export_static.py), so the build database keeps only the data
the pipeline loads and the export reads.

Revision ID: 0009
Revises: 0008
Create Date: 2026-11-29
"""

import os

import sqlalchemy as sa
from alembic import op

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    has_table = bind.execute(sa.text("SELECT to_regclass('public.planned_hike') IS NOT NULL")).scalar()
    kept = bind.execute(sa.text("SELECT count(*) FROM planned_hike")).scalar() if has_table else 0
    if kept and os.environ.get("WALTER_DROP_PLANNED") != "1":
        raise RuntimeError(
            f"planned_hike still holds {kept} planned hike(s): planned hikes now live in the browser."
            " Move them first (see data/db/export_planned.py), then run again with WALTER_DROP_PLANNED=1."
        )
    op.execute("DROP TABLE IF EXISTS planned_hike")
    op.execute("DROP TABLE IF EXISTS meteo_forecast")
    op.execute("DROP TABLE IF EXISTS meteo_run")
    op.execute("DROP TABLE IF EXISTS meteo_point")
    op.execute("DROP TABLE IF EXISTS sm_stage_photos")
    op.execute("DROP EXTENSION IF EXISTS pgrouting")


def downgrade() -> None:
    raise NotImplementedError("the API that used these tables is gone; restore from git history if needed")
