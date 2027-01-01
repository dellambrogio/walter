# 14 Cross-country skiing: wind, centres, ski rental

Cross-country skiing has the wind (**Weather** tab → **Wind**: MeteoSwiss ICON-CH1, 8 to 16
h, today and tomorrow; ICON-CH2 for the 3 days after), a filter by the day's gusts, cross-country centres (from SchweizMobil's routes and OpenStreetMap), ski
rental (OpenStreetMap) and, in a trail's card, the SchweizMobil route it's on with its status.

Needs, for all: Cross-country skiing; locally `just wind` (and `just fog`, `just snow`) run
today.

### XC-01 The activity
1. Open Cross-country skiing; **Layers** → **More layers**.
2. Open a link with `activity=xcski&base=light&ov=xcski,sledging`.

**Expected:** **Cross-country centres** in the short sheet, after Lifts, and **Ski rental** in More layers, Rental and sharing; no sledge runs anywhere. The link shows the ski trails only.

### XC-02 The wind on the map
1. Weather tab → **Wind** alone; zoom to the Goms (Oberwald – Münster), today, then tomorrow.
2. Hover the map; zoom in and out; pan. Pick the last day.

**Expected:** the map is tinted by the gusts (clear under 20 km/h, then green-blue, the stronger the darker, darkest from 80 km/h)
with dark arrows edged in white, pointing where the wind blows, bigger when it's stronger, about one every 60 px, redrawn after a
pan. The panel has the colours with their km/h. Hovering an arrow (not between
them) tells the wind, its direction and the gusts there. Every activity has it. A day past the forecast: "Wind: no forecast yet, until …".

### XC-04 The gusts filter
1. Filters → **The day’s gusts, at most**: pick 30 km/h, then 50, then Any.
2. Pick 30 km/h; reload; then copy the address and open it in a private window.

**Expected:** each limit keeps only the trails whose gusts stay under it; Any
all of them. The link has `twind=30` and the filter comes back.

### XC-05 Centres
1. Layers → **Cross-country centres**; zoom to the Goms; hover the skier dot at Oberwald; click it.
2. In its card click a ski trail; then close it and open the centre again; turn the layer off.

**Expected:** about 130 centres nationwide, grey-blue dots with a skier. Hover: its name, how many ski trails. The
card: "Cross-country centre", its name, how many ski trails, the snow there (today's
with no plan; regression: it was missing then) and the minutes from the stop; Snow report ↗ and Webcam ↗, its ski trails as
buttons, the SchweizMobil routes ↗, the stop, what's within 1 km (eating, toilets, parking, …), who runs it and its website. A trail button opens the trail in its place. Turning the layer off closes it.

### XC-06 SchweizMobil route and status on a trail
1. Open Rottenloipe (Goms); then a ski trail on no route (e.g. Loipe Stoos-Seilstock,
   `#trail=r9268909`; not Funloipe Obergoms, which runs along Rottenloipe and counts as on it).

**Expected:** Rottenloipe's whole card: "SchweizMobil: 640 Rottenloipe ↗" (its page) and the status as the resort
reports it (Open / Closed / No status today, with the snow report's link), or "No live snow report" when
SchweizMobil has none (in Dec 2026 its report answers 401 for every route). A trail on no route: neither line.

### XC-07 Ski rental
1. Layers → More layers → **Ski rental**; zoom to Davos, then to the Engadin (Pontresina); hover a dot, click it.

**Expected:** plain grey-blue dots from zoom 11, with two upright skis and a pole from zoom 12; hover and card as other places (MP-02): its name, "Ski rental",
"Cross-country ski rental" or "Ski shop", and its website when OpenStreetMap has it. About 60 in
Switzerland.

### XC-08 Picking a trail
**Needs:** Cross-country skiing activity, zoomed in on a centre with several trails (e.g. Goms); on a computer and on a
phone.
1. Hover a trail a few pixels to the side of its line, then click there.
2. On a phone, tap close to a thin trail line.
3. Click a webcam or a centre that sits on a trail.

**Expected:** the cursor is a pointer and the click (tap) opens the trail, without having to hit the thin line exactly
(about 10 px either side on a computer, 16 px on a phone); where trails run side by side, the nearest one
opens; a webcam or centre on a trail opens itself, not the trail.
