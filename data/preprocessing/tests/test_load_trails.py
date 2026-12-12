import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).parents[1]))
from load_trails import kinds  # noqa: E402


def test_kinds_keep_the_hiking_network_and_the_streets_one_may_walk() -> None:
    rows = [
        # OBJEKTART, WANDERWEGE, KUNSTBAUTE, VERKEHRSBE, kind
        ("2m Weg", "Bergwanderweg", "Keine", "Keine", "Bergwanderweg"),
        ("4m Strasse", "Wanderweg", "Tunnel", "Keine", "Wanderweg"),  # a hiking trail through a tunnel stays
        ("1m Weg", None, "Keine", "Keine", "Weg"),
        ("6m Strasse", None, "Bruecke", "Keine", "Strasse"),
        ("Platz", None, "Keine", "Allgemeine Verkehrsbeschraenkung", "Strasse"),
        ("Autobahn", None, "Keine", "Keine", None),
        ("Einfahrt", None, "Keine", "Keine", None),
        ("4m Strasse", None, "Tunnel", "Keine", None),
        ("3m Strasse", None, "Keine", "Panzerpiste", None),
        ("Klettersteig", None, "Keine", "Keine", None),
    ]
    frame = pd.DataFrame(rows, columns=["OBJEKTART", "WANDERWEGE", "KUNSTBAUTE", "VERKEHRSBE", "kind"])
    got = kinds(frame.OBJEKTART, frame.WANDERWEGE, frame.KUNSTBAUTE, frame.VERKEHRSBE)
    assert got.tolist() == frame.kind.tolist()
