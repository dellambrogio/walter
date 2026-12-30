# 19 Stages done

**Hiked**, beside the star in a stage's mini dock, marks the stage as done, kept in this browser (localStorage,
`walter.done`): a green tick before it in the results and a ✓ in its tip on the map; **Hide hiked** in the Filters drawer (after
Favourites) leaves those stages out. One of My Hikes has it too (DO-04), its mark kept with the hike.

Needs, for all: a fresh profile (or ☰ Walter → Data → User data → Reset), Hiking.

### DO-01 Mark a stage as done, and unmark it
1. Open `#stage=1.02` (Via Alpina, Sargans → Weisstannen); tap **Hiked** in the mini dock.
2. Search `via alpina`; close the panel and hover the stage on the map.
3. Reload; open the stage again and tap **Hiked** once more.

**Expected:** the tick is an outline ("Mark as hiked") before, white on green after ("Hiked: take the mark away"). In the
list only that stage has a green tick before its name; its tip on the map starts with "✓". It's still there after the
reload, and gone everywhere at once when unmarked. On a phone 360 px wide the mini dock's six texts are whole.

### DO-02 The Hide hiked filter
1. With no stage done, open the Filters drawer. Mark two stages as done, and look at it again.
2. Tap **Hide hiked**; then Clear.
3. With it on, copy the link (it has `nodone=1`) and open it in a private window.

**Expected:** no Hide hiked while nothing is done. On, the two stages are gone from the list (the count two less)
and from the map, and My Hikes not done stay; Clear brings them back. The private window has the filter on and hides nothing: a link
carries the filter, not the marks.

### DO-03 Export and Import
1. Mark two stages as done; ☰ Walter → Data → User data → **Export…**.
2. Reset, mark one other stage as done, then **Import…** that file.
3. Import a file exported before the mark existed (no `done` in it).

**Expected:** the message says "…, and 2 hiked marks."; all three stages are marked, without a reload. The older file
adds its hikes and leaves the marks as they are.

### DO-04 One of My Hikes done
1. Save two hikes in My Hikes. Open one; tap **Hiked** in its mini dock (Edit, **Hiked**, GPX, then Flyover, Share, Delete).
2. Look at the My Hikes drawer's list and at the results; close the panel and hover the hike on the map. Reload.
3. Open it, press **Edit**, add a point and press **Done** (Edit's).
4. Tap **Hide hiked** in the filters; then Clear.
5. ☰ Walter → Data → User data → **Export…**, delete the hike, then **Import…** the file.
6. Open the hike and tap **Hiked** once more.

**Expected:** 1: the tick turns white on green. 2: a green tick before its name in both lists, its place and date in the drawer's the same as before; its
tip starts with "✓"; still so after the reload. 3: still done. 4: Hide hiked is there even with no stage done; on, the hike is gone
from the results and the map (it stays in the drawer's list), the other one stays. 5: the imported hike is done. 6: the mark is gone everywhere.
