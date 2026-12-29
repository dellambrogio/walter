"""Tests for getting the bundle's Release and checking a new bundle against it."""

import json
import subprocess
import sys
import tarfile
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parents[1]))
import release  # noqa: E402


def lifts(linked: int) -> str:
    links = ["Bern_I8507000" if i < linked else None for i in range(100)]
    return json.dumps({"features": [{"properties": {"id": i, "sbb_stops": s}} for i, s in enumerate(links)]})


def bundle(folder: Path, **changes: str | None) -> Path:
    """A small bundle; a change gives a file (its "/" as "__") other text, or None to leave it out."""
    files: dict[str, str | None] = {
        "stages.json": "s" * 5000,
        "myswitzerland.json": "m" * 5000,
        "lifts.geojson": lifts(40),
        "fog/index.json": "f" * 5000,
        **{f"stages/{i}.json": "x" * 100 for i in range(100)},
        **{name.replace("__", "/"): text for name, text in changes.items()},
    }
    for name, text in files.items():
        if text is not None:
            (folder / name).parent.mkdir(parents=True, exist_ok=True)
            (folder / name).write_text(text)
    return folder


def pack(folder: Path, archive: Path) -> Path:
    with tarfile.open(archive, "w:gz") as tar:
        tar.add(folder, arcname=".")
    return archive


@pytest.fixture
def repo(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """A clone whose data/release.txt names data-1, its archive in the cache; no bundle yet."""

    def git(*args: str, cwd: Path = tmp_path) -> None:
        who = ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false"]
        subprocess.run(["git", *who, *args], cwd=cwd, check=True, capture_output=True)

    git("init", "-q", "-b", "main", "origin")
    origin, clone = tmp_path / "origin", tmp_path / "clone"
    (origin / "data").mkdir()
    (origin / "data/release.txt").write_text("data-1\n")
    git("add", ".", cwd=origin)
    git("commit", "-qm", "one", cwd=origin)
    git("clone", "-q", "origin", "clone")
    monkeypatch.setattr(release, "ROOT", clone)
    monkeypatch.setattr(release, "STATIC", clone / "data/processed/static")
    monkeypatch.setattr(release, "RELEASE", clone / "data/release.txt")
    monkeypatch.setattr(release, "CACHE", clone / "data/raw/release")
    release.CACHE.mkdir(parents=True)
    pack(bundle(tmp_path / "one"), release.CACHE / "data-1.tar.gz")
    return clone


def test_the_same_bundle_loses_nothing_and_forecasts_dont_count(tmp_path: Path) -> None:
    old = release.in_archive(pack(bundle(tmp_path / "old"), tmp_path / "old.tar.gz"))
    assert release.losses(old, release.in_folder(bundle(tmp_path / "new", fog__index__json=None))) == []
    (tmp_path / "new/fog/index.json").unlink()
    assert release.losses(old, release.in_folder(tmp_path / "new")) == []


def test_a_missing_file_a_smaller_folder_and_lost_links_are_found(tmp_path: Path) -> None:
    old = release.in_folder(bundle(tmp_path / "old"))
    changes: dict[str, str | None] = {f"stages__{i}.json": None for i in range(30)}
    new = bundle(tmp_path / "new", **changes, **{"myswitzerland.json": None, "lifts.geojson": lifts(0)})
    assert release.losses(old, release.in_folder(new)) == [
        "lifts.geojson: 0 with sbb_stops, was 40",
        "myswitzerland.json: missing",
        "stages/: 70 files, was 100",
        "stages/: 7,000 bytes, was 10,000",
    ]


def test_fetch_replaces_the_old_bundle_but_keeps_its_forecasts(repo: Path) -> None:
    bundle(release.STATIC, gone="old", fog__index="newer")
    (release.STATIC / release.MARKER).write_text("data-0\n")
    release.fetch(force=False)
    assert release.marker(release.STATIC) == "data-1"
    assert not (release.STATIC / "gone").exists()
    assert (release.STATIC / "fog/index").read_text() == "newer"
    assert [p.name for p in release.STATIC.parent.iterdir()] == ["static"]
    release.check(force=False)


def test_fetch_leaves_a_bundle_built_here_unless_forced(repo: Path) -> None:
    bundle(release.STATIC, mine="built here")
    with pytest.raises(SystemExit, match="built or unpacked on this machine"):
        release.fetch(force=False)
    assert (release.STATIC / "mine").exists()
    release.fetch(force=True)
    assert not (release.STATIC / "mine").exists()


def test_check_refuses_a_smaller_bundle_unless_forced(repo: Path) -> None:
    bundle(release.STATIC, **{"myswitzerland.json": None})
    with pytest.raises(SystemExit, match="myswitzerland.json: missing"):
        release.check(force=False)
    release.check(force=True)


def test_check_refuses_a_bundle_from_another_release(repo: Path) -> None:
    bundle(release.STATIC)
    (release.STATIC / release.MARKER).write_text("data-0\n")
    with pytest.raises(SystemExit, match="comes from data-0"):
        release.check(force=False)


def test_check_refuses_when_someone_else_has_published_even_forced(repo: Path, tmp_path: Path) -> None:
    bundle(release.STATIC)
    origin = tmp_path / "origin"
    (origin / "data/release.txt").write_text("data-2\n")
    who = ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false"]
    subprocess.run(["git", *who, "commit", "-qam", "two"], cwd=origin, check=True)
    with pytest.raises(SystemExit, match="git pull"):
        release.check(force=True)


def test_after_publishing_the_bundle_is_that_release(repo: Path, tmp_path: Path) -> None:
    bundle(release.STATIC)
    release.published("data-2", pack(release.STATIC, tmp_path / "walter-data.tar.gz"))
    assert release.RELEASE.read_text() == "data-2\n"
    assert [p.name for p in release.CACHE.iterdir()] == ["data-2.tar.gz"]
    release.check(force=False)
