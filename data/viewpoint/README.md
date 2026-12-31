# The viewpoints' database

`just viewpoints` (`viewpoints.py`) works out how good each of OpenStreetMap's viewpoints is, a score from 0 to 100, and
from which zoom the map shows it. `just export-static` does it too, at its end. It reads what that export left, so it asks no
site anything; only the terrain model is downloaded when missing (`data/ref/swissaltiregio_80m.tif`, about 100 MB).

```
just viewpoints        # about 10 seconds
just viewpoints-ui     # the database in the browser
```

## The view

From swissALTIRegio, swisstopo's heights of Switzerland and some 50 km around it, at 80 m (`view.py`): rays every half
degree out to 60 km, with the Earth's curvature. For each viewpoint:

| Column | What |
|---|---|
| `far_km` | how far the ground is seen, averaged over all directions |
| `farthest_km`, `farthest_deg` | the farthest ground seen, and which way |
| `open` | the part of the circle where 10 km or more are seen |
| `peaks` | the named peaks in sight, up to 60 km |
| `above_m` | how high it stands over the ground 3 km around |
| `facing_deg` | the middle of the best view, 60° wide: the peaks that stand out (60%) and how far one sees (40%); where the app's panorama opens (`facing` in the bundle). Within OpenStreetMap's `direction` when it has one (`direction.py`) |
| `rose` | km seen every 5°, from north |

**What it doesn't know:** woods and houses (a clearing's view may be better than the real one), and anything smaller than 80 m (at
the edge of a gorge or a cliff it may be worse). A tower counts with its height, 40 m at most.

## The score

A weighted sum (`score.py`), its parts from 0 to 1:

| Part | Points | From |
|---|---|---|
| `view` | 50 | `far_km` (40%), `peaks` (30%, the first ones count the most), `above_m` (30%) |
| `known` | 30 | on Wikipedia (40%), a name (30%), a photo in OpenStreetMap (15%), a website or a description (15%) |
| `touristic` | 20 | the hotels, lifts and sights within 3 km ([`tourism.py`](../webcam/tourism.py), the webcams') |

## Names

Three in four have no name in OpenStreetMap. Those get one from swissNAMES3D, swisstopo's names (`names.py`):

1. a summit, pass, rock or viewpoint of swisstopo's within 100 m (a tower within 30 m) gives its own, "Chapfenstein", to the
   closest viewpoint only;
2. else the closest of those or of the names of fields and places within 300 m: "Viewpoint near Wissiflue";
3. else the same within 500 m, hamlets and villages too. Farther, none.

They're apart from OpenStreetMap's: `given`, `given_kind` and `given_m` (how far) in the database, `name_from` in the bundle. They
don't count in the score. The page's name filter shows them alone.

## Which show first on the map

As the webcams ([`levels.py`](../webcam/levels.py)): from the whole country in, the best first, a viewpoint joins when it's 44 px
from those already there, and stays from then on; from zoom 13 all show. One under 12 points shows only then. The bundle's
`places/viewpoints.geojson` has each one's `level` (that zoom) and `rank` (0 the best); without them, as in an older bundle,
the app shows all from zoom 10. Those closed to the public (`access` no or private) are in the database only.

## The database

`raw/viewpoints.db` (SQLite, git-ignored), written anew each time: the table `viewpoints`, a row each with its OpenStreetMap tags, and
`about` (the date of OpenStreetMap's answer). `just viewpoints-ui` (`ui/`, http://127.0.0.1:8096/, for this machine only, read
only) shows them on a map and in a list, with filters and as the app shows them at a zoom; a click gives one's score by part, how far one
sees in each direction, and its tags. Or in SQL:

```
sqlite3 data/viewpoint/raw/viewpoints.db "SELECT name, score, far_km, peaks FROM viewpoints ORDER BY score DESC LIMIT 20"
```

## The views along a hike

`just panorama` (`panorama.py`, and run by `export_static.py`) gives each stage a score from 0 to 100, for the app's sort Best views and Plan's suggested hikes:
the `view` part above every 500 m along it, half its average, half its best fifth. In the bundle's `panorama.json`, by
stage id. Half the stages are over 29, one in five over 45. A valley under high walls scores low, as one doesn't see far there.

## Tests

`just test`, in `tests/`: made-up terrain and elements, no network.
