"""The types the webcam crawler's parts share: a link a source gave, what a visit found, a camera."""

from typing import Literal, NotRequired, TypedDict

Source = Literal["osm", "schweizmobil", "sites", "networks", "manual"]
SOURCES: tuple[Source, ...] = ("osm", "schweizmobil", "sites", "networks", "manual")

Verdict = Literal[
    "image", "image-changing", "viewer", "stale", "page-only", "link-only", "not-webcam", "dead", "blocked"
]
VERDICTS: tuple[Verdict, ...] = (
    "image",
    "image-changing",
    "viewer",
    "stale",
    "page-only",
    "link-only",
    "not-webcam",
    "dead",
    "blocked",
)


class Link(TypedDict):
    """One candidate link, as a source gave it (a line of links.jsonl)."""

    source: Source
    ref: str  # where in the source: "node/123", "route:snowshoe/966/link:3", "lift:Example", "bachtel"
    url: str
    name: str | None
    lon: float | None  # WGS84, None when the source has no place
    lat: float | None
    tag: NotRequired[str]  # osm: the tag the URL came from
    # sites: the place kind (lift, hut, hotel…); schweizmobil: arrival, direction or detour;
    # networks: the network (foto-webcam, panomax)
    kind: NotRequired[str]
    found_on: NotRequired[str]  # sites: the page the link was found on
    note: NotRequired[str]


class Image(TypedDict):
    url: str
    stable_url: bool
    type: str | None
    width: int | None
    height: int | None
    updated: str | None  # UTC, ISO: when it was last renewed, as far as we can tell
    every_min: int | None
    hotlink: Literal["ok", "refused", "unknown"]


class Spot(TypedDict):
    """Where a viewer says its camera stands, and what it calls it."""

    name: str | None
    lon: float
    lat: float


class Viewer(TypedDict):
    kind: str  # roundshot, panomax, feratel, foto-webcam, youtube, yellow
    id: str
    still: str | None  # how to get a still image by its id, when known
    spot: NotRequired[Spot]  # roundshot: from its settings (places.py)


class SourceRef(TypedDict):
    source: Source
    ref: str


class Camera(TypedDict):
    """One camera (a feature's properties in webcams.geojson): links merged, with the verdict."""

    id: str
    name: str | None
    page: str
    sources: list[SourceRef]
    verdict: Verdict
    image: Image | None
    viewer: Viewer | None
    host: str
    checked: str  # UTC, ISO
    status: int | None  # HTTP status of the page, None when not visited or no answer
    note: str | None
    lon: NotRequired[float]  # dropped into the geometry when written
    lat: NotRequired[float]
    kinds: NotRequired[list[str]]  # the place kinds of the sources (sites), for the report
    meteoswiss: NotRequired[bool]
