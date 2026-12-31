# 13 Ski trails

Cross-country skiing lists the cross-country ski trails (OpenStreetMap, joined into whole trails, heights from
swissALTI3D): filters, a list, and a card like a hike's. The sledge runs are built too, but no
activity shows them.

Needs, for all: Cross-country skiing, a start station in Settings. Wind, centres and ski rental: [14-xc-skiing.md](14-xc-skiing.md).

### WT-01 The list and its filters
1. Open **Ski trails**.
2. **Filters**: go through Length, Time, Ascent, Difficulty, Groomed for and Distance from <station> in turn; then turn on **Lit**; then **Clear**.

**Expected:** about 470 ski trails; each has its name, that it's a ski trail, its time and length, up and down where known, and its travel time. Each filter
narrows the list and the map: the trails left out are faded, not hidden. Clear brings everything back.

### WT-02 Search and sort
1. Search "loipe"; then clear it.
2. Sort by **Shortest**, **Longest** and **Nearest**.

**Expected:** "loipe" finds many ski trails. The sorts order the list.

### WT-03 Hover and click on the map
1. Zoom into the Engadin (St. Moritz – Pontresina); hover a ski trail; then click it.
2. In a wide window hover a trail in the list.

**Expected:** no tip on hover (its card has the facts), the cursor a pointer. A click opens its card
with the trail outlined in black over a white halo. Hovering one in the list keeps only that trail at full strength on the map.

### WT-05 A network
1. Search and open Rottenloipe (Goms), whole.

**Expected:** "Ski trail · a network of trails", high 1'222–1'368 m instead of up and down, no profile, no Fly along it,
and the note that its length is all of them; all its branches outlined on the map. Its plan has the trains to and from
the stop nearest it.

### WT-06 Links, Back and Escape
1. With a trail open and a filter set (e.g. Difficulty: easy), reload the page; copy the address and
   open it in a private window.
2. Press Escape; open another trail and press the browser's Back.
3. With a trail open, open a webcam or place on the map (turn its layer on), then a trail again.

**Expected:** the link has `trail=<id>` and `tdif=easy`; reload and the private window open the same trail and
filter. Escape and Back close it (Back doesn't leave the site). A webcam or place takes the trail's place
and a trail theirs.

### WT-07 Hiking activities unchanged
1. Switch to Hiking, then back to Cross-country skiing.

**Expected:** Hiking has its own filters and list (not the trails'); Cross-country skiing the trails'
again, its filters as left.

### WT-08 No closed trails (regression)
1. In the list, search "rellerli", then "alter verlauf".

**Expected:** no ski trail for either (a closed sledge run and the Engadin marathon's old course before 2021). Trails on old railway beds are still there.

### WT-09 The count leaves out the kind not shown (regression)
1. In Cross-country skiing, open the list; then **Lit** in Filters; then Clear.

**Expected:** "469 ski trails" (about 470), fewer with Lit: never the sledge runs the activity doesn't show (it said "… of 580 trails").
