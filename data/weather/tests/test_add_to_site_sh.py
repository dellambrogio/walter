"""add_to_site.sh: the site gets the weather made last, and keeps the Release's where there's none"""

import subprocess
from pathlib import Path

SCRIPT = Path(__file__).parents[1] / "add_to_site.sh"


def write(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content)


def test_puts_the_weather_made_last_over_the_releases(tmp_path: Path) -> None:
    kept, site = tmp_path / "kept", tmp_path / "site"
    write(kept / "fog/index.json", "made")
    write(kept / "forecast/daily.json", "made")
    write(kept / "snow/half.png", "no index")
    write(kept / ".wind-half/index.json", "half made")
    write(site / "fog/index.json", "release")
    write(site / "fog/old.png", "release")
    write(site / "snow/index.json", "release")
    write(site / "stages.json", "release")

    done = subprocess.run([SCRIPT, kept, site], capture_output=True, text=True, check=True)

    files = {str(f.relative_to(site)): f.read_text() for f in site.rglob("*") if f.is_file()}
    assert files == {
        "fog/index.json": "made",
        "forecast/daily.json": "made",
        "snow/index.json": "release",
        "stages.json": "release",
    }
    assert done.stdout.count("::warning::") == 6


def test_leaves_the_site_as_it_is_with_nothing_made(tmp_path: Path) -> None:
    write(tmp_path / "site/fog/index.json", "release")
    subprocess.run([SCRIPT, tmp_path / "none", tmp_path / "site"], check=True)
    assert (tmp_path / "site/fog/index.json").read_text() == "release"
