"""Tests for the mountain restaurants (no network)."""

import io
import sys
import zipfile
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import mountain_restaurants as mr  # noqa: E402

HEAD = "UUID;NAME;GEBAEUDENUTZUNG;E;N;Z"
INN = {"NAME": "Berggasthaus Bäregg", "E": "2646000", "N": "1162000", "Z": "1772.4"}


def archive(*rows: str) -> bytes:
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w") as z:
        z.writestr("swissNAMES3D_PKT.csv", "\ufeff" + "\n".join([HEAD, *rows]))
    return data.getvalue()


def osm(east: float, **tags: str) -> dict:
    lon, lat = mr.Transformer.from_crs(2056, 4326, always_xy=True).transform(2646000 + east, 1162000)
    return {"type": "node", "id": 1, "lon": lon, "lat": lat, "tags": tags}


def props(*elements: dict) -> dict:
    (feature,) = mr.restaurants([INN], {"elements": list(elements)})["features"]
    return feature["properties"]


def test_only_remote_inns_from_the_height_up_each_once() -> None:
    found = mr.inns(
        archive(
            "1;Alpbeizli;Gasthof abgelegen;2646000;1162000;1500",
            "1;Buvette;Gasthof abgelegen;2646000;1162000;1500",
            "2;Seerose;Gasthof abgelegen;2646000;1162000;450",
            "3;Turm;Aussichtsturm;2646000;1162000;1500",
        )
    )
    assert [r["NAME"] for r in found] == ["Alpbeizli"]
    with pytest.raises(ValueError, match="no remote inns"):
        mr.inns(archive())


def test_details_from_the_nearest_of_the_same_name() -> None:
    assert props(
        osm(5, name="Restaurant Gletscher", website="https://other/"),
        osm(100, name="Baregg", website="https://far/"),
        osm(20, name="Bäregg", website="https://baregg/", opening_hours="Mo-Su 08:00-18:00", ele="1"),
    ) == {
        "name": "Berggasthaus Bäregg",
        "height_m": 1772,
        "url": "https://baregg/",
        "hours": "Mon–Sun 08:00–18:00",
    }


def test_no_details_from_another_name_or_too_far() -> None:
    alone = {"name": "Berggasthaus Bäregg", "height_m": 1772}
    assert props(osm(5, name="Berggasthaus Gletscher", website="https://x/")) == alone
    assert props(osm(200, name="Bäregg", website="https://x/")) == alone
    assert props(osm(5, website="https://x/")) == alone


@pytest.mark.parametrize(
    ("tag", "text"),
    [
        (None, None),
        ("24/7", "Always open"),
        ("Mo-Fr 09:00-17:00; Su,PH off", "Mon–Fri 09:00–17:00; Sun, public holidays closed"),
        ("Jun-Oct: Tu-Su 11:00-14:00,17:00-22:00", "Jun–Oct: Tue–Sun 11:00–14:00, 17:00–22:00"),
        ('"nur bei Mo-Wetter"', "nur bei Mo-Wetter"),
        ("Fr 17:00+", "Fri 17:00+"),
    ],
)
def test_opening_hours(tag: str | None, text: str | None) -> None:
    assert mr.opening_hours(tag) == text


def test_a_hut_only_with_a_restaurant_and_an_inn_once() -> None:
    def names(rows: list[dict], *elements: dict) -> list[str]:
        found = mr.restaurants(rows, {"elements": list(elements)})["features"]
        return [f["properties"]["name"] for f in found]

    hut = osm(5, name="Bäregg", tourism="alpine_hut")
    assert names([{**INN, "NAME": "Bäregghütte Bäregg"}], hut) == []
    assert names([INN], hut) == [INN["NAME"]]  # a Berggasthaus
    both = [hut, osm(9, name="Bäregg", amenity="restaurant")]
    assert names([{**INN, "NAME": "Berghaus Bäregg"}], *both) == ["Berghaus Bäregg"]
    assert names([{**INN, "NAME": "Schreckhornhütte SAC"}]) == []
    beside, away = {**INN, "E": "2646020"}, {**INN, "E": "2649000"}
    assert names([INN, beside, away]) == [INN["NAME"]] * 2
