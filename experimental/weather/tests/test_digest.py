"""Tests for digest.py with made-up forecast files (dates in July 1969)."""

import datetime as dt
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import digest  # noqa: E402

META = (
    "point_id;point_type_id;station_abbr;postal_code;point_name;point_type_de;point_type_fr;point_type_it;"
    "point_type_en;point_height_masl;point_coordinates_lv95_east;point_coordinates_lv95_north;"
    "point_coordinates_wgs84_lat;point_coordinates_wgs84_lon\n"
    "100;2;;3818;Grindelwald;;;;;1034;2645000;1164000;46.6;8.0\n"
    "200;3;;;Testhorn;;;;;3000;2650000;1160000;46.5;8.1\n"
    "300;2;;9999;Nowhere;;;;;500;2600000;1200000;47.0;7.4\n"
)
RUN = dt.datetime(1969, 7, 20, 0, tzinfo=dt.UTC)


def hourly(param: str, key: tuple[str, str], start: dt.datetime, hours: int, value: float) -> list[str]:
    return [f"{key[1]};{key[0]};{(start + dt.timedelta(hours=h)):%Y%m%d%H%M};{value}" for h in range(hours)]


def files() -> dict[str, str]:
    header = "point_id;point_type_id;Date;{}\n"
    # Local day 20 July 1969 (no summer time in Switzerland until 1981: UTC+1): from 23:00 UTC on the 19th
    day_start = dt.datetime(1969, 7, 19, 23, tzinfo=dt.UTC)
    sun = hourly("sre000h0", ("2", "100"), day_start, 24, 30)  # 30 min every hour -> 12 h
    sun += hourly("sre000h0", ("2", "100"), day_start + dt.timedelta(days=1), 5, 60)  # cut off: dropped
    zero = hourly("zprfr0hs", ("2", "100"), day_start, 24, 3000)
    zero[14] = zero[14].rsplit(";", 1)[0] + ";2500"  # 14 h after 00 local = 14:00 local: in daytime
    zero[3] = zero[3].rsplit(";", 1)[0] + ";1000"  # 03:00 local: night, ignored
    return {
        "rka150p0": header.format("rka150p0") + "100;2;196907200000;1.5\n100;2;196907210000;-\n",
        "tre200pn": header.format("tre200pn") + "100;2;196907200000;8\n200;3;196907200000;-6\n",
        "tre200px": header.format("tre200px") + "100;2;196907200000;21\n",
        "sre000h0": header.format("sre000h0") + "\n".join(sun) + "\n",
        "zprfr0hs": header.format("zprfr0hs") + "\n".join(zero) + "\n",
    }


def test_digest_values_per_point_and_day() -> None:
    weather = digest.digest(RUN, META, files(), dt.date(1969, 7, 20))
    assert weather["dates"] == ["1969-07-20"]
    assert weather["fields"] == ["sun_h", "precip_mm", "tmin", "tmax", "zero_m"]
    points = {p["id"]: p for p in weather["points"]}  # type: ignore[union-attr]
    assert set(points) == {100, 200}  # 300 has no forecast
    assert points[100]["name"] == "3818 Grindelwald"
    assert points[100]["x"] == 2645000
    assert points[100]["days"] == [[12.0, 1.5, 8.0, 21.0, 2500]]
    assert points[200]["days"] == [[None, None, -6.0, None, None]]


def test_past_days_are_dropped() -> None:
    weather = digest.digest(RUN, META, files(), dt.date(1969, 7, 21))
    assert weather["dates"] == []


def test_fallback_copies_the_live_forecast(tmp_path: Path, monkeypatch) -> None:  # noqa: ANN001
    def unreachable(now: dt.datetime) -> dict[str, object]:
        raise OSError("MeteoSwiss down")

    monkeypatch.setattr(digest, "build", unreachable)
    monkeypatch.setattr(digest, "fetch", lambda url: '{"run":"1969-07-20T00:00:00+00:00"}')
    out = tmp_path / "weather.json"
    assert digest.main([str(out), "--fallback", "https://example.org/weather.json"]) == 0
    assert out.read_text() == '{"run":"1969-07-20T00:00:00+00:00"}'
