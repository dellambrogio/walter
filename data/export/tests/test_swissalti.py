"""Tests for heights from swissALTI3D (a made-up tile, no network)."""

import sys
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import swissalti as s  # noqa: E402


def test_the_newest_2_m_tile_of_each() -> None:
    def item(year: str, key: str) -> dict:
        name = f"swissalti3d_{year}_{key}"
        return {
            "id": name,
            "assets": {
                f"{name}_0.5_2056_5728.tif": {"href": f"https://x/{name}_0.5.tif"},
                f"{name}_2_2056_5728.tif": {"href": f"https://x/{name}_2.tif"},
            },
        }

    found = s.newest([item("2019", "2662-1146"), item("2024", "2662-1146"), item("2019", "2663-1146")])
    assert found == {
        (2662, 1146): "https://x/swissalti3d_2024_2662-1146_2.tif",
        (2663, 1146): "https://x/swissalti3d_2019_2663-1146_2.tif",
    }


def test_a_2_m_tile_kept_as_a_10_m_grid_in_decimetres() -> None:
    tile = np.full((500, 500), 1234.56)
    tile[:5, :5] = np.nan  # the north-west 10 m cell has no data
    grid = s.shrink(tile)
    assert grid.shape == (100, 100) and grid.dtype == np.uint16
    assert grid[0, 0] == s.NODATA and grid[50, 50] == 12346


def test_heights_between_the_cells(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(s, "CACHE", tmp_path)
    # a slope rising 1 m every 10 m to the east: in decimetres, rows north to south
    grid = np.tile((np.arange(100) * 10 + 10000).astype(np.uint16), (100, 1))
    np.save(s.path((2600, 1200)), grid)
    heights = s.Heights()
    assert heights.at(2600005.0, 1200005.0) == 1000.0  # a cell's centre
    assert heights.at(2600010.0, 1200500.0) == 1000.5  # halfway between two cells
    assert np.isnan(heights.at(2700000.0, 1200000.0))  # no tile there
