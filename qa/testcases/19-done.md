# 19 Hiked and ridden

**Mark as hiked** in a hike's whole card (**Mark as ridden** in a ride's) keeps a mark in this browser: a green tick beside its name, a ✓ in its tip on the map, a group **Hiked** (Ridden) under Favourites; **Hide hiked** in the filters
leaves those out. One of My Hikes has it too, its mark kept with the hike.

Needs, for all: a fresh profile (or Data → Your data → Reset Walter), Hiking.

### DO-01 Mark a hike as hiked, and take the mark away
1. Open `#activity=hiking&stage=1.02` (Sargans → Weisstannen), whole; tap **Mark as hiked**; on a phone lower the card.
2. Close it; look at it in the list, then in **Favourites**; with a mouse, hover it on the map. Reload.
3. Open it from there and tap **Hiked**.

**Expected:** 1: a green tick beside its name, also in the short card. 2: the tick in the list on that one only; Favourites has a group Hiked with it, below the favourites, still after the
reload; its tip starts with "✓". 3: the ticks and the group are gone at once.

### DO-02 The Hide hiked filter
1. With nothing hiked, open Filters. Mark two hikes, and look again.
2. Turn on **Hide hiked**; then Clear.
3. With it on, copy the address (it has `nodone=1`) and open it in a private window.

**Expected:** no Hide hiked while nothing is hiked. On, the two are gone from the list (the count two less)
and from the map; Clear brings them back. The private window has the filter on and hides nothing: a link
carries the filter, not the marks.

### DO-03 Export and Import
1. Mark two hikes; Data → Your data → **Export**.
2. Reset, mark one other hike, then **Import** that file.
3. Import a file exported before the mark existed (no `done` in it).

**Expected:** the message says how many hikes, "and 2 hiked marks"; all three are marked, without a reload. The older file
adds its hikes and leaves the marks as they are.

### DO-04 One of My Hikes hiked
1. Save two hikes in My Hikes. Open one, whole; tap **Mark as hiked**.
2. Look at the list of My Hikes; close the card and hover the hike on the map. Reload.
3. Open it, **Edit**, add a point, **Done**.
4. Data → Your data → **Export**, delete the hike, then **Import** the file.
5. Open the hike and tap **Hiked**.

**Expected:** 2: it's under Hiked, with a green tick; its
tip starts with "✓"; still so after the reload. 3: still hiked. 4: the imported hike is hiked. 5: the mark is gone everywhere.
