"""Where the webcam crawler's candidate links come from: a module per source, each with a links() that gives
its Links. foto_webcam and panomax are together the source "networks" (network_list.py: what they share).

They import the crawler's own modules (fetch, model…), so data/webcam has to be on sys.path (crawl.py and the
tests put it there).
"""

from collections.abc import Iterable, Iterator

from model import Link


def dedupe(links: Iterable[Link]) -> Iterator[Link]:
    """The same URL from the same source and ref once."""
    seen: set[tuple[str, str, str]] = set()
    for link in links:
        key = (link["source"], link["ref"], link["url"])
        if key not in seen:
            seen.add(key)
            yield link
