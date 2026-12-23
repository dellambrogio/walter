# Webcams (crawled)

Webcams beyond MeteoSwiss's: hotels', huts', lifts' and tourist offices' cameras, found by crawling their sites,
OpenStreetMap, SchweizMobil's route links and the foto-webcam.eu and Panomax networks' lists (`data/webcam/`, `just webcams`, run by hand, not by the deploy).

**Source:** the static bundle's `webcams.geojson`, written by the crawl (kept when `export_static.py` rebuilds the
bundle, as the fog). Only cameras the app can use, one per page and per place: a live image (renewed, the same
URL each time, loading from another site), a Roundshot panorama by its id, or else a link to the camera's page or
viewer (Feratel, Panomax, YouTube…). Each says from which zoom the map
shows it and which is the better one (`level`, `rank`, `data/webcam/levels.py`), MeteoSwiss's by station in `meteoswiss`; an older
bundle without them shows all at every zoom. MeteoSwiss's own cameras are left out: the app has them from MeteoSwiss
(`../meteoswiss/webcams.ts`); the Webcams layer shows both (`../../layers/webcams.ts`).

The images are loaded by the browser from each camera's own site, as the page that shows it would. Each
image's site is credited in its panel.
