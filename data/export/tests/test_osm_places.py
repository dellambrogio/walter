"""Tests for the places from OpenStreetMap (no network)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
import osm_places  # noqa: E402


def node(id: int, **tags: str) -> dict:
    return {"type": "node", "id": id, "lon": 8.123456, "lat": 46.654321, "tags": tags}


def kinds(*elements: dict) -> dict[str, list[dict]]:
    found = osm_places.places({"elements": list(elements)})
    return {kind: [f["properties"] for f in c["features"]] for kind, c in found.items() if c["features"]}


def test_each_place_goes_to_its_kind() -> None:
    assert kinds(
        node(1, tourism="alpine_hut", name="Mischabelhütte", operator="AACZ", capacity="120", ele="3340"),
        node(2, tourism="alpine_hut", name="Blüemlisalphütte SAC"),  # an SAC hut: in sac_huts.geojson
        node(3, amenity="drinking_water"),
        node(4, amenity="drinking_water", drinking_water="no"),
        node(5, tourism="viewpoint", name="Aussicht"),
        node(6, leisure="firepit"),
        node(7, tourism="picnic_site", fireplace="yes"),
        node(8, amenity="shelter", shelter_type="public_transport"),
        node(9, amenity="shelter", shelter_type="lean_to", website="https://x/"),
    ) == {
        "mountainhuts": [{"name": "Mischabelhütte", "height_m": 3340, "detail": "Mountain hut, 120 beds"}],
        "water": [{}],
        "viewpoints": [{"name": "Aussicht"}],
        "picnic": [{"detail": "Fireplace"}, {"detail": "Picnic site with fireplace"}],
        "shelters": [{"detail": "Lean-to", "url": "https://x/"}],
    }


def test_points_and_ways() -> None:
    way = {"type": "way", "id": 1, "center": {"lon": 7.0, "lat": 46.0}, "tags": {"tourism": "viewpoint"}}
    found = osm_places.places({"elements": [node(1, tourism="viewpoint"), way]})["viewpoints"]["features"]
    assert [f["geometry"]["coordinates"] for f in found] == [[8.12346, 46.65432], [7.0, 46.0]]


def test_description_wikipedia_and_commons() -> None:
    viewpoint = node(
        1,
        tourism="viewpoint",
        name="Gurten",
        description="  Aussicht   auf die Alpen ",
        wikipedia="de:Gurten (Berg)",
        wikimedia_commons="File:Gurten.jpg",
    )
    (props,) = kinds(viewpoint)["viewpoints"]
    assert props == {
        "name": "Gurten",
        "description": "Aussicht auf die Alpen",
        "wikipedia": "https://de.wikipedia.org/wiki/Gurten_%28Berg%29",
        "commons": "File:Gurten.jpg",
    }


def test_wikipedia_from_wikidata_and_long_descriptions() -> None:
    long = "Blick " * 100
    found = osm_places.places(
        {
            "elements": [
                node(1, tourism="viewpoint", wikidata="Q72", description=long, wikimedia_commons="Category:X")
            ]
        },
        {"Q72": "https://en.wikipedia.org/wiki/Z%C3%BCrich"},
    )
    props = found["viewpoints"]["features"][0]["properties"]
    assert props["wikipedia"] == "https://en.wikipedia.org/wiki/Z%C3%BCrich"
    assert len(props["description"]) <= osm_places.DESCRIPTION_MAX and props["description"].endswith("…")
    assert "commons" not in props  # a category isn't a photo


def test_accommodation_and_services() -> None:
    assert kinds(
        node(1, tourism="hotel", name="Kulm", stars="4"),
        node(2, tourism="hotel", stars="4S"),
        node(3, tourism="guest_house", guest_house="bed_and_breakfast"),
        node(4, tourism="hostel"),
        node(5, tourism="camp_site", name="TCS Camping"),
        node(6, amenity="bicycle_rental", network="PubliBike"),
        node(7, leisure="swimming_area", name="Strandbad"),
        node(8, leisure="bathing_place", access="private"),
        node(9, leisure="sports_centre", sport="swimming;fitness"),
        node(10, tourism="attraction", name="Rheinfall"),
        node(11, historic="castle", name="Schloss Thun"),
        node(12, tourism="museum", historic="castle", name="Château de Chillon"),
    ) == {
        "hotels": [{"name": "Kulm", "detail": "Hotel, 4 stars"}, {"detail": "Hotel, 4 stars"}],
        "guesthouses": [{"detail": "B&B"}, {"detail": "Hostel"}],
        "camping": [{"name": "TCS Camping", "detail": "Campsite"}],
        "bikerental": [{"detail": "Bike rental, PubliBike"}],
        "swimming": [{"name": "Strandbad", "detail": "Lido"}, {"detail": "Swimming pool"}],
        "sights": [
            {"name": "Rheinfall", "detail": "Sight"},
            {"name": "Schloss Thun", "detail": "Castle"},
            {"name": "Château de Chillon", "detail": "Museum"},
        ],
    }


def test_ski_rental() -> None:
    assert kinds(
        node(1, shop="ski", name="Bike & Ski"),
        node(2, shop="sports", rental="ski;snowboard", name="Sport Gamma"),
        node(3, amenity="ski_rental"),
        node(4, shop="sports", rental="nordic_ski;ski", name="Langlaufzentrum"),
        node(5, shop="sports", rental="bicycle"),
    ) == {
        "skirental": [
            {"name": "Bike & Ski", "detail": "Ski shop"},
            {"name": "Sport Gamma", "detail": "Ski rental"},
            {"detail": "Ski rental"},
            {"name": "Langlaufzentrum", "detail": "Cross-country ski rental"},
        ],
    }


def test_toilets() -> None:
    assert kinds(
        node(1, amenity="toilets"),
        node(2, amenity="toilets", fee="no", wheelchair="yes", changing_table="yes", name="WC Bahnhof"),
        node(3, amenity="toilets", fee="yes"),
        node(4, amenity="toilets", access="customers"),  # a restaurant's: not public
        node(5, amenity="toilets", access="private"),
    ) == {
        "toilets": [
            {"detail": "Toilets"},
            {"name": "WC Bahnhof", "detail": "Toilets, free, wheelchair accessible, changing table"},
            {"detail": "Toilets, fee"},
        ],
    }
