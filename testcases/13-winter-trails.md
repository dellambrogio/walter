# 13 Ski trails and sledge runs

Cross-country skiing lists the cross-country ski trails (OpenStreetMap, joined into whole trails, heights from
swissALTI3D): chips to filter them, a list, and a panel like a stage's. The sledge runs are built too, but no
built-in activity shows them since Snow sports became Cross-country skiing (C.3 brings them back): the cases marked
*(sledge, parked)* wait for that; until then, run them in an activity of your own with Sledge runs on.

Needs, for all: Cross-country skiing (the activity switch), a start station in Settings (for the distance chip and
connections). Wind, centres and ski rental: [14-xc-skiing.md](14-xc-skiing.md).

### WT-01 The list and its chips
1. Open the results list (the lens at the end of the search box); turn off the Map area only chip.
2. Open Length, Time, Ascent, Difficulty, Style and Distance from <station> in turn, move a slider or untick an
   option; then tap **Lit**; then **Clear**.

**Expected:** about 470 ski trails ("… of 469 trails"), no Ski trails / Sledge runs chips and no Descent chip
(only in an activity with both kinds, *sledge, parked*); each row has the trail's colour (blue), name, kind, km, time
and ↑, its traits (easy, classic and skating, lit, loop, network) and its distance from the station. Each chip
narrows the list and the map: the trails left out are faded, not hidden. Clear brings everything back.

### WT-02 Search and sort
1. Type "preda" in the search box; then clear it and type "loipe" *("preda": sledge, parked)*.
2. Sort by Length, Time and Distance from <station>.

**Expected:** "preda" finds Preda - Bergün only; "loipe" many ski trails. The sorts order the list; trails without
the value come last.

### WT-03 Hover and click on the map
1. Zoom into the Engadin (St. Moritz – Pontresina); hover a ski trail; then click it.
2. Hover a row in the list.

**Expected:** no tip on hover (the panel has the facts), the cursor a pointer. A click opens its panel
with the trail outlined in black over a white halo. Hovering a row keeps only that trail at full strength on the map.

### WT-04 The trail panel *(sledge, parked)*
1. Open Preda - Bergün from the list.
2. Hover the elevation profile; pick a connection there and one back.

**Expected:** the map flies to it. The panel: Sledge run; its name; Length 4.3 km, Time ~2 h, Ascent ~0 m, Descent
~370 m, Steepest; a profile falling from ~1,750 m to ~1,380 m over the same 4.3 km as its Length (regression: it ran to 5.4 km; the hovered spot shows on the map); the weather; the
connections to the stop at its foot (Bergün/Bravuogn) and back; the Plan with a "Sledging …" block. The note credits
OpenStreetMap and swissALTI3D.

### WT-05 A network
1. Open Rottenloipe (Goms).

**Expected:** "a network of trails" under its name, Heights 1,222–1,368 m instead of ascent and descent, no profile,
and the note that its length is all of its trails; all its branches outlined on the map. Connections go to and from
the stop nearest it.

### WT-06 Links, Back and Escape
1. With a trail open and a filter set (e.g. Difficulty: easy), reload the page; copy the link (share button) and
   open it in a private window.
2. Press Escape; open another trail and press the browser's Back.
3. With a trail open, click a stage-free spot: open a webcam or place (turn its layer on), then a trail again.

**Expected:** the link has `trail=<id>` and `tdif=easy`; reload and the private window open the same trail and
filter. Escape and Back close the panel (Back doesn't leave the site). A webcam or place replaces the trail's panel
and a trail replaces theirs.

### WT-07 Hiking activities unchanged
1. Switch to Hiking, then back to Cross-country skiing.

**Expected:** Hiking shows the stage filters and list as before (no trail chips); Cross-country skiing the trail
chips and list again, its filters as left.

### WT-08 No closed trails (regression)
1. In the list (the Map area only chip off), search "rellerli", then "alter verlauf".
2. Zoom to the Rellerli above Schönried (Saanenland), sledge runs on *(sledge, parked)*.

**Expected:** nothing found for either (a closed sledge run and the Engadin marathon's old course before 2021); no
sledge run drawn on the Rellerli's old track. Trails on old railway beds are still there.

### WT-09 The count leaves out the kind not shown (regression)
1. In Cross-country skiing, open the results list; turn off the Map area only chip.
2. Tap **Lit**; then **Clear**.

**Expected:** the count is "469 of 469 trails" (about 470), then "… of 469 trails" with Lit: the total counts the
ski trails only, not the sledge runs the activity doesn't show (it said "… of 580 trails").
