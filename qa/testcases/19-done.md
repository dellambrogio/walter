# 19 Stages done

**Done**, beside the star in a stage's mini dock, marks the stage as done, kept in this browser (localStorage,
`walter.done`): a green tick before it in the results and a ✓ in its tip on the map; the **Hide done** chip (after
Favourites) leaves those stages out.

Needs, for all: a fresh profile (or ☰ Walter → Data → User data → Reset), Hiking.

### DO-01 Mark a stage as done, and unmark it
1. Open `#stage=1.02` (Via Alpina, Sargans → Weisstannen); tap **Done** in the mini dock.
2. Search `via alpina`; close the panel and hover the stage on the map.
3. Reload; open the stage again and tap **Done** once more.

**Expected:** the tick is an outline ("Mark as done") before, white on green after ("Done: take the mark away"). In the
list only that stage has a green tick before its name; its tip on the map starts with "✓". It's still there after the
reload, and gone everywhere at once when unmarked. On a phone 360 px wide the mini dock's six texts are whole.

### DO-02 The Hide done chip
1. With no stage done, open the results. Mark two stages as done, and look at the chips again.
2. Tap **Hide done**; then Clear.
3. With it on, copy the link (it has `nodone=1`) and open it in a private window.

**Expected:** no chip while nothing is done. On, it's pressed, the two stages are gone from the list (the count two less)
and from the map, and My Hikes stay; Clear brings them back. The private window has the chip on and hides nothing: a link
carries the chip, not the marks.

### DO-03 Export and Import
1. Mark two stages as done; ☰ Walter → Data → User data → **Export…**.
2. Reset, mark one other stage as done, then **Import…** that file.
3. Import a file exported before Done existed (no `done` in it).

**Expected:** the message says "…, and 2 stages done."; all three stages are marked, without a reload. The older file
adds its hikes and leaves the marks as they are.
