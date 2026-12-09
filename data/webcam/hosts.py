"""Hosts the crawler treats apart: those whose content may only be linked (checked to answer, never read), and
those known to be no camera (classified without a visit). A host matches itself and its subdomains."""

import re

# bergfex's terms (AGB §7) forbid taking its content: a link to it is kept, verdict link-only (any of its
# country domains: bergfex.ch, .at, .cz…)
LINK_ONLY = re.compile(r"(^|\.)bergfex\.[a-z]+$")
# wind stations and the like, linked as "webcam" in OSM
NOT_WEBCAM = ("pioupiou.fr", "pioupiou.com", "windy.com", "meteoblue.com")


def matches(host: str, domains: tuple[str, ...]) -> bool:
    host = host.lower().rstrip(".")
    return any(host == d or host.endswith("." + d) for d in domains)


def link_only(host: str) -> bool:
    return bool(LINK_ONLY.search(host.lower().rstrip(".")))


def not_webcam(host: str) -> bool:
    return matches(host, NOT_WEBCAM)
