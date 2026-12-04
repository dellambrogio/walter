# TODO

- [ ] Google Analytics
- [ ] Too many layers: a way to turn capabilities on and off from the UI, some sort of settings
- [ ] Your own dock: add folders, move them around, add items to a folder, rename a folder, delete a folder…
- [ ] Modes (e.g. summer, winter). A mode is:
  - a name
  - which capabilities are on and which are off
  - the layout of the dock
- [x] Copy a SchweizMobil stage to My Hikes: routed along the stage's line on the hiking trails (refused when the
  stage is mostly off them), `routeAlongTrails`
- [x] Places from OpenStreetMap, a new dock group: mountain huts, drinking water, viewpoints, picnic & fire,
  shelters (`data/export/osm_places.py`)
- [x] Lifts: a link for each lift: its website, else its timetable on sbb.ch for the hiking day
  (`data/export/lift_links.py`; 332 of 771, the rest are mostly ski chairlifts)
- [x] SAC huts on the map, each with a link to book it (OpenStreetMap, `data/export/sac_huts.py`)
- [x] Draw the public transport trip on the map (there and back), as a line: the real track from Open Journey
  Planner on opentransportdata.swiss (`app/src/data_providers/opentransportdata`)
- [x] Snow trails: SchweizMobil's and the cantons' snowshoe and winter hiking trails as hikes (levels in the
  dock, off by default), `data/preprocessing/load_winter.py`
