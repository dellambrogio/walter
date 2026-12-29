import gzip
from pathlib import Path

import pytest
import site_files_for_app as site


@pytest.fixture
def dist(tmp_path: Path) -> Path:
    for name, content in {
        "index.html": b"<html>" * 100,
        "data/stages.json": b"[1, 2]" * 100,
        "data/copy.json": b"[1, 2]" * 100,
        "data/streets/1_2.bin.gz": gzip.compress(b"street"),
        "data/stages.pmtiles": b"\0" * 1000,
        "data/fog/index.json": b"{}",
    }.items():
        path = tmp_path / "dist" / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
    return tmp_path / "dist"


def test_list_leaves_out_the_forecasts_and_itself(dist: Path) -> None:
    site.list_site(dist, "100 abc")
    site.list_site(dist, "100 abc")
    head, *lines = (dist / "android/files.txt").read_text().splitlines()
    assert head == "100 abc" == (dist / "android/version.txt").read_text().strip()
    assert [line.split(" ", 2)[2] for line in lines] == [
        "index.html", "data/copy.json", "data/stages.json", "data/stages.pmtiles", "data/streets/1_2.bin.gz",
    ]  # fmt: skip


def test_pack_gives_back_each_file(dist: Path, tmp_path: Path) -> None:
    out = tmp_path / "out"
    site.pack_site(dist, dist / "data", out, "100 abc")
    pack = (out / "site.pack").read_bytes()
    places = {p[0]: p[1:] for p in (line.split() for line in (out / "pack.txt").read_text().splitlines())}
    lines = (out / "files.txt").read_text().splitlines()[1:]
    assert len(places) == len(lines) - 1  # the copy is there once
    for line in lines:
        key, size, name = line.split(" ", 2)
        offset, length, zipped = map(int, places[key])
        stored = pack[offset : offset + length]
        content = gzip.decompress(stored) if zipped else stored
        assert content == (dist / name).read_bytes()
        assert len(content) == int(size)
        assert not (zipped and name.endswith((".gz", ".pmtiles")))


def test_personal_data_is_refused(dist: Path) -> None:
    (dist / "data/personal").mkdir()
    with pytest.raises(SystemExit):
        site.list_site(dist, "100 abc")
