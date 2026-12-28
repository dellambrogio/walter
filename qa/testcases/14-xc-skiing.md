# 14 Cross-country skiing: wind, centres, ski rental

Cross-country skiing (the activity that replaced Snow sports) adds the wind and gusts (MeteoSwiss ICON-CH1, 8 to 16
h, today and tomorrow; ICON-CH2 for the 3 days after), a Wind filter, cross-country centres (from SchweizMobil's routes and OpenStreetMap), ski
rental (OpenStreetMap) and, in a trail's panel, the SchweizMobil route it's on with its status.

Needs, for all: Cross-country skiing (the activity switch); locally `just wind` (and `just fog`, `just snow`) run
today. XC-06 needs a start station in Settings.

### XC-01 The activity
1. Open the activity switch; pick Cross-country skiing. Open **Layers**.
2. Open a link with `activity=xcski&ov=xcski,sledging`.

**Expected:** the activity is called Cross-country skiing (no Snow sports); its Layers has Ski trails, Wind,
Cross-country centres and Ski rental among the rest, no Sledge runs. The link shows the ski trails only: the
sledge runs aren't turned on, and the filters have no Ski / Sledge choice.

### XC-02 The wind on the map
1. Turn **Wind** on (Weather); zoom to the Goms (Oberwald – Münster), hiking day today, then tomorrow.
2. Hover the map; zoom in and out; pan.

**Expected:** the map is tinted by the gusts (clear under 20 km/h, then green-blue, the stronger the darker, darkest from 80 km/h)
with dark arrows edged in white, pointing where the wind blows, bigger when it's stronger, about one every 60 px, redrawn after a
pan. The map legend at the right edge: "<day> <hour>" and a **Gusts** row with the colours and their km/h (20, 40, 60, 80). Hovering an arrow (not between
them) tells the wind, its direction and the gusts there. A day past tomorrow (or no forecast): the Gusts row says "no forecast for <day> (until <last day>)".

### XC-03 The wind on a trail
1. Open Hangloipe (Goms) from the list.

**Expected:** a Wind section: "Gusts up to N km/h on the trail, wind up to M km/h", and a row per hour (8, 10, 12,
14, 16) with the direction it comes from and the gusts, coloured as on the map; the note says it's a forecast 10 m
above the ground, calmer in a forest.

### XC-04 The Wind filter
1. In the Filters drawer, under the day's gusts, pick 30 km/h, then 50, then Any.
2. Pick 30 km/h; reload; then copy the link and open it in a private window.
3. Pick a hiking day without a forecast (in 3 days).

**Expected:** each limit keeps only the trails whose gusts stay under it (the list rows show "· gusts N km/h"); Any
shows all. The link has `twind=30` and the filter comes back. Without a forecast its choices are greyed out and say why;
the filter leaves the list alone.

### XC-05 Centres
1. Turn on **Cross-country centres** (Places); zoom to the Goms; hover the skier dot at Oberwald; click it.
2. In its panel click a ski trail; then close it and open the centre again; turn the layer off.

**Expected:** about 130 centres nationwide, grey-blue dots with a skier. Hover: its name, how many ski trails. The
panel: "Cross-country skiing at Oberwald", what's within 1 km (eating, toilets, parking, …), the operator and
website, the stop and its walk, the modelled snow (today's
with no hiking day picked; regression: it was missing then), links to the snow report and the webcam, its ski trails (6) as
buttons, the SchweizMobil route (640 Rottenloipe ↗), the wind at the centre, the weather and (with a station) the
connections. A trail button opens the trail's panel in its place. Turning the layer off closes the panel.

### XC-06 SchweizMobil route and status on a trail
1. Open Rottenloipe (Goms); then a ski trail on no route (e.g. Loipe Stoos-Seilstock,
   `#trail=r9268909`; not Funloipe Obergoms, which runs along Rottenloipe and counts as on it).

**Expected:** Rottenloipe's panel: "SchweizMobil: 640 Rottenloipe ↗" (its page) and the status as the resort
reports it (Open / Closed / No status today, with the snow report's link), or "No live snow report" when
SchweizMobil has none (in Dec 2026 its report answers 401 for every route). A trail on no route: neither line.

### XC-07 Ski rental
1. Turn on **Ski rental** (Places); zoom to Davos, then to the Engadin (Pontresina); hover a dot, click it.

**Expected:** plain grey-blue dots from zoom 11, with two upright skis and a pole from zoom 12; hover and panel as other places: its name, "Ski rental",
"Cross-country ski rental" or "Ski shop", and its website (in the mini dock) when OpenStreetMap has it. About 60 in
Switzerland.

### XC-08 Picking a trail
**Needs:** Cross-country skiing activity, zoomed in on a centre with several trails (e.g. Goms); on a computer and on a
phone.
1. Hover a trail a few pixels to the side of its line, then click there.
2. On a phone, tap close to a thin trail line.
3. Click a webcam or a centre that sits on a trail.

**Expected:** the trail's tooltip shows and the click (tap) opens it, without having to hit the thin line exactly
(about 10 px either side on a computer, 16 px on a phone); where trails run side by side, the nearest one
opens; a webcam or centre on a trail opens itself, not the trail.
