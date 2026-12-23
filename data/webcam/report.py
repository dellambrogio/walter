"""report.md: what the crawl found, in tables (spec R13, the shape of .tmp/webcam/output.md)."""

import sys
from collections import Counter
from collections.abc import Iterable
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from classify import Finding  # noqa: E402
from model import SOURCES, VERDICTS, Camera, Link  # noqa: E402

USABLE = ("image", "image-changing", "viewer")
TOP_HOSTS = 25
EXAMPLES = 3
MAX_CHANGES = 40
STILL = {
    "roundshot": "yes, by its backend id (as MeteoSwiss's) or the number its page names",
    "foto-webcam": "yes (current/1920.jpg)",
    "youtube": "no (a video)",
}


def table(head: list[str], rows: Iterable[list[object]], right: Iterable[int] = ()) -> list[str]:
    right = set(right)
    out = [
        "| " + " | ".join(head) + " |",
        "|" + "|".join("---:" if i in right else "---" for i in range(len(head))) + "|",
    ]
    out += [
        "| " + " | ".join("" if v is None else str(v).replace("|", "\\|") for v in row) + " |" for row in rows
    ]
    return out + [""]


def sources_of(c: Camera) -> set[str]:
    return {s["source"] for s in c["sources"]}


def build(
    day: str,
    links: list[Link],
    cams: list[Camera],
    outside: list[Camera],
    minutes: float,
    requests: int,
) -> str:
    lines = [f"# Webcams: crawl of {day}", ""]
    per_source = Counter(lk["source"] for lk in links)
    unique = len({lk["url"] for lk in links})
    lines += [
        f"{len(links):,} links ({', '.join(f'{s} {per_source[s]:,}' for s in SOURCES if per_source[s])}), "
        f"{unique:,} different URLs → {len(cams):,} cameras after merging; {len(outside)} more placed "
        f"outside Switzerland, left out. {requests:,} requests, {minutes:.0f} min.",
        "",
    ]

    lines += ["## Verdicts", ""]
    by_verdict = Counter(c["verdict"] for c in cams)
    placed = Counter(c["verdict"] for c in cams if "lon" in c)
    lines += table(
        ["Verdict", "Cameras", "With a place"], ([v, by_verdict[v], placed[v]] for v in VERDICTS), [1, 2]
    )
    usable, usable_placed = sum(by_verdict[v] for v in USABLE), sum(placed[v] for v in USABLE)
    lines += [
        f"Usable (image, image-changing, viewer): {usable:,}, with a place {usable_placed:,}.",
        "",
    ]

    lines += ["## Per source", "", "A camera counts for each source that led to it.", ""]
    lines += table(
        ["Source", *VERDICTS],
        (
            [s, *(sum(1 for c in cams if s in sources_of(c) and c["verdict"] == v) for v in VERDICTS)]
            for s in SOURCES
        ),
        range(1, len(VERDICTS) + 1),
    )

    kinds = sorted({k for c in cams for k in c.get("kinds", [])})
    if kinds:
        lines += ["## Site scan, per place kind", ""]
        lines += table(
            ["Kind", "Cameras", *VERDICTS[:4]],
            (
                [
                    k,
                    sum(1 for c in cams if k in c.get("kinds", [])),
                    *(
                        sum(1 for c in cams if k in c.get("kinds", []) and c["verdict"] == v)
                        for v in VERDICTS[:4]
                    ),
                ]
                for k in kinds
            ),
            range(1, 6),
        )

    lines += ["## Viewer kinds", ""]
    viewer_kinds = Counter(c["viewer"]["kind"] for c in cams if c["viewer"])
    lines += table(
        ["Kind", "Cameras", "Still image by id?"],
        ([k, n, STILL.get(k, "to check")] for k, n in viewer_kinds.most_common()),
        [1],
    )
    meteo = sum(1 for c in cams if c.get("meteoswiss"))
    lines += [f"MeteoSwiss's Roundshots among them: {meteo} (the app has them already).", ""]

    lines += ["## Images", ""]
    images = [c for c in cams if c["image"] and c["verdict"] in ("image", "image-changing")]
    hot = Counter(c["image"]["hotlink"] for c in images if c["image"])
    every = Counter(c["image"]["every_min"] for c in images if c["image"] and c["image"]["every_min"])
    lines += [
        f"{len(images)} images: hotlink {', '.join(f'{k} {n}' for k, n in hot.most_common())}.",
        "Renewed every (min): "
        + (", ".join(f"{k}: {n}" for k, n in sorted(every.items())) or "not known yet (needs a second run)")
        + ".",
        "",
    ]

    lines += ["## Hosts with the most cameras", ""]
    hosts = Counter(c["host"] for c in cams)
    lines += table(
        ["Host", "Cameras", "Verdicts"],
        (
            [
                h,
                n,
                ", ".join(
                    f"{v} {k}" for v, k in Counter(c["verdict"] for c in cams if c["host"] == h).most_common()
                ),
            ]
            for h, n in hosts.most_common(TOP_HOSTS)
        ),
        [1],
    )

    lines += ["## Sources overlap", "", "Cameras found by both (the diagonal: by that source).", ""]
    lines += table(
        ["", *SOURCES],
        ([a, *(sum(1 for c in cams if {a, b} <= sources_of(c)) for b in SOURCES)] for a in SOURCES),
        range(1, 5),
    )
    only = ", ".join(
        f"{s} {sum(1 for c in cams if sources_of(c) == {s} and c['verdict'] in USABLE)}" for s in SOURCES
    )
    lines += [f"Usable cameras found by one source only: {only}.", ""]

    lines += ["## Examples", ""]
    for v in VERDICTS:
        some = [c for c in cams if c["verdict"] == v][:EXAMPLES]
        if not some:
            continue
        lines += [f"**{v}**", ""]
        for c in some:
            what = (
                c["image"]["url"]
                if c["image"]
                else (f"{c['viewer']['kind']} {c['viewer']['id']}" if c["viewer"] else "")
            )
            lines.append(
                f"- {c['name'] or '(no name)'}: {c['page']}"
                + (f" → {what}" if what else "")
                + (f" ({c['note']})" if c["note"] else "")
            )
        lines.append("")

    lines += ["## Problems", "", "Hosts that refused us or didn't answer.", ""]
    bad = Counter((c["host"], c["verdict"]) for c in cams if c["verdict"] in ("blocked", "dead"))
    notes: dict[tuple[str, str], Counter[str]] = {}
    for c in cams:
        if c["verdict"] in ("blocked", "dead"):
            notes.setdefault((c["host"], c["verdict"]), Counter())[(c["note"] or "")[:60]] += 1
    lines += table(
        ["Host", "Verdict", "Cameras", "Why"],
        (
            [h, v, n, ", ".join(k for k, _ in notes[(h, v)].most_common(2))]
            for (h, v), n in bad.most_common(40)
        ),
        [2],
    )
    return "\n".join(lines)


def changes(before: dict[str, set[str]], now: dict[str, list[Finding]]) -> list[str]:
    """The links that became usable, or stopped being so, since the last whole run (none: no section)."""
    if not before:
        return []

    def usable(verdicts: Iterable[str]) -> bool:
        return any(v in USABLE for v in verdicts)

    was = {url for url, verdicts in before.items() if usable(verdicts)}
    found = {url: [f["verdict"] for f in fs] for url, fs in now.items()}
    new = sorted(url for url, verdicts in found.items() if usable(verdicts) and url not in was)
    lost = sorted(url for url in was if not usable(found.get(url, [])))
    lines = [
        "",
        "## Since the last whole run",
        "",
        f"{len(new)} links became usable, {len(lost)} no longer are.",
        "",
    ]
    for title, some in (("New", new), ("Gone", lost)):
        if some:
            lines += [f"**{title}**", ""]
            for url in some[:MAX_CHANGES]:
                then = ", ".join(sorted(before.get(url, {"not a link"})))
                lines.append(f"- {url}: {then} → {', '.join(sorted(set(found.get(url, ['not a link']))))}")
            lines += [f"- … and {len(some) - MAX_CHANGES} more"] if len(some) > MAX_CHANGES else []
            lines.append("")
    return lines
