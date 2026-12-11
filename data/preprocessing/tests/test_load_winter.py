import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
from load_winter import ends, grade, text  # noqa: E402


def test_ends_from_descriptions() -> None:
    assert ends("Saas-Fee–Restaurant Alpenblick –Saas-Fee, Hannig", "x") == ("Saas-Fee", "Saas-Fee, Hannig")
    assert ends("Palasuit - Vichères", "x") == ("Palasuit", "Vichères")
    assert ends("Richenen -Gassen", "x") == ("Richenen", "Gassen")
    assert ends("Val-d'Illiez-Champoussin", "x") == ("Val-d'Illiez", "Champoussin")
    assert ends("Saas-Almagell, Sportplatz-Saas-Almagell, Furggstalden", "x") == (
        "Saas-Almagell, Sportplatz",
        "Saas-Almagell, Furggstalden",
    )
    assert ends("Morgins-Morgins", "x") == ("Morgins", "Morgins")
    assert ends("Schwägalp", "x") == ("Schwägalp", "Schwägalp")
    assert ends("", "Hannig Trail") == ("Hannig Trail", "Hannig Trail")


def test_grades_and_empty_fields() -> None:
    assert [grade(g) for g in ("leicht", "mittel", "schwer", "blue", "red", "black", None)] == [
        "easy",
        "medium",
        "difficult",
        "easy",
        "medium",
        "difficult",
        "easy",
    ]
    assert text(float("nan")) is None and text(None) is None and text(" ") is None and text(" 377 ") == "377"
