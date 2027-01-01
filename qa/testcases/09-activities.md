# 09 Activities

Hiking, Winter hiking, Cycling and Cross-country skiing: the logo → **Activity**. Each has its own list, filters, layers and plan.

### MO-16 Each activity
1. The logo → **Activity**: pick Winter hiking, **Cycling**, then **Cross-country skiing**.
2. Switch back to Hiking.
3. Open links with `activity=mtb`, `activity=skating` and `activity=sledging`.

**Expected:** 1: the second tab is Hikes, Rides, then Ski trails, with that many of them. On the map, at first: the snowshoe and winter hiking trails (old rose; light pink, dashed); SchweizMobil's cycling and mountain bike routes; the ski
trails (turquoise), no sledge runs. 2: the hikes, with Hiking's own layers as they were left. 3: from before the merge, they open Cycling twice, then Cross-country skiing.

### MO-15 Each activity's base map
**Needs:** a private window (no layers kept for any activity yet).
1. Open Walter on Hiking, then switch to **Winter hiking**, **Cycling** and **Cross-country skiing**.
2. In Winter hiking pick the base map **National map**, switch to Hiking, then back.
3. Open a link with `activity=winter-hiking&base=aerial&ov=trails`.

**Expected:** 1: Hiking and Cycling start on Satellite, the two winter ones on Light. 2: National map is kept for Winter hiking, Satellite for Hiking. 3: the link's base map.

### MO-09 The activity is remembered
1. Pick Cycling, change its layers, reload the site's plain address.

**Expected:** still Cycling, with its layers as left. (A fresh browser opens in the season's: Winter hiking from December to February, else Hiking.)

### MO-17 A fresh start from before 0.8.0 (migration 0.8.0)
**Needs:** a hike saved in My Hikes, a favourite and a start station; then in DevTools set
`walter.version` to `0.7.14`.
1. Reload.
2. Close the Welcome and reload again.

**Expected:** Walter starts as on a first visit: the Welcome shows, and the favourite, the start
station and each activity's layers are gone. The hike is still in My Hikes. `walter.version`
and About say the current version. The second reload changes nothing, and the Welcome doesn't come back.

### MO-19 Old links, from before activities
1. Open a link with `preset=winter`, then one with `mode=winter`, then one with `activity=summer`, then one with an activity that isn't there (`activity=c-abc`).
2. Switch to Cycling and look at the address.

**Expected:** the first two open Winter hiking, and the address then says `activity=winter-hiking`; the third opens
Hiking (`activity=hiking`); the last the season's activity. After the switch the address says `activity=cycling`, never `preset=`.

### MO-20 Hikes after an activity without any (regression)
1. In Cross-country skiing, reload the page, then switch to **Hiking**.
2. Go back to Cross-country skiing, reload, then switch to **Winter hiking**. Do the same from **Cycling** to **Hiking**.

**Expected:** all the activity's hikes are in the list and on the map (`976 hikes` in Hiking), never none.

### MO-21 Switching activity closes what's open
1. In Hiking open a hike (e.g. `#stage=1.11&activity=hiking`), then switch to **Winter hiking**.
2. In Cross-country skiing open a ski trail, then switch to **Hiking**. In Hiking open one of My Hikes, then switch.
3. In Hiking plan a hike for a day, switch to **Winter hiking**, look at **Plan**, then go back to **Hiking** and reload.

**Expected:** the card and the route picked on the map go, the address has no `stage=`, `route=` or `trail=`, and the
map stays where it is. 3: no hike in the plan, in neither activity nor after the reload: Plan is at Where. Until the reload the day is still the one picked.

### MO-22 The hiking trails in Hiking and Winter hiking (regression)
**Needs:** a fresh browser (or Reset Walter).
1. Open `#activity=winter-hiking&map=13/46.62/7.95`, then switch to **Cycling**, **Cross-country skiing** and **Hiking**.
2. In Winter hiking switch **Trails** on in Layers, in Hiking off; go to Winter hiking and back.

**Expected:** 1: the hiking trails are on the map in Hiking, and Trails is on in Layers; in Winter hiking the tile is there, off; Cycling and Cross-country skiing have neither. 2: they are still off in
Hiking, and on in Winter hiking.

### MO-23 A cycling, mountain bike or skating route
1. Open `#activity=cycling&map=13/46.32/7.98` (Brig) and click a blue line.
2. Click a stretch several routes share (e.g. along the lake at Vevey, `map=13/46.46/6.84`), then one under **Also on this road**.
3. Reload the page.
4. Click an orange-brown line. Filters → Kind → **Skating routes** and click a violet line (e.g. `map=12/46.55/9.90`, the Engadin).
5. Open `#activity=cycling&ride=mtb.779` whole and point along the profile.
6. Open `#activity=cycling&ride=cycling.6`, **See the 7 stages**, pick stage 2, then **Stage 3 →**, then **All stages**. Reload on a stage.
7. Close it and click the route's line near Splügen (`map=12/46.55/9.32`).

**Expected:** 1: the route, or the stage clicked if it has several, is outlined and its card opens: its number and name, from → to, riding (with ~: an estimate), long, up and down, **Choose a day** or **Plan for** the day. 2: the others there are listed; the one clicked takes the
card and the outline. 3: the same route is open again. 4: a mountain bike route, with its technique too; "Engadin Skate".
5: the spot moves along the route on the map. Below the profile, Surface: a bar on the same scale, then the km and share of
Paved, Unpaved and Single trail; then Traffic: a bar, the km and share of each kind (Small roads and paths, Quiet, Moderate, Busy…) and the busiest road's vehicles a day.
6: the whole route says how many stages and lists them; each opens in the same card, from its top, with its own facts, only it outlined, the map going to it; reloaded, the same stage. 7: the stage at the click opens, not the whole route.

### MO-24 Closures on the cycling, mountain bike and skating routes
**Needs:** the internet (geo.admin.ch); the closures change, so the places may differ.
1. Open `#activity=cycling&ride=cycling.5`, whole.
2. Click one of the closures listed, then **Show … more** if it's there.
3. Close the route and open `#activity=cycling&map=9/46.36/7.06`; zoom to a yellow line away from the blue and orange-brown ones and click it.
4. In Hiking, switch on **Closures & detours** and click a closed trail.

**Expected:** 1: the day and how many closures and detours are on the way, or "no closures found". The
first three are listed, those without a detour first, with why and until when. 2: what the canton says unfolds; the others show. 3: closed
stretches are red, detours yellow, over the routes; the click opens "Detour" or "Route closed" with where, why and how long. 4: "Trail closed", hiking trails' closures only.
