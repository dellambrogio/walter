# 12 Favourites

**Add to favourites** in a hike's or a ride's whole card (a phone's **Details**) makes it a favourite, kept in this browser: listed under Hikes → **Favourites**, on the map with a gold outline from afar and a star on its number from zoom 10; **Favourites** in the filters
keeps only those. Ski trails have none.

Needs, for all: a fresh profile (or Data → Your data → Reset Walter), Hiking.

### FA-01 Add a favourite
1. Open a hike (e.g. ViaBerna 16, Grindelwald, First → Rosenlaui) on the map; **Details** on a phone, tap **Add to favourites**.
2. Close it; with a mouse, hover it on the map.
3. Hikes → **Favourites**.

**Expected:** the button's star is gold after, and it says Favourite. On the map the
hike has a gold outline around its line below zoom 10; from zoom 10 a gold star beside its
number instead, on every favourite in view (a snowshoe trail without a number keeps the outline); its tip starts with "★".
Under Favourites it's the only one, with "1 favourite".

### FA-02 Take it away
1. Open the favourite again, whole; tap **Favourite**.

**Expected:** the star is an outline again; the gold on the map goes, and Favourites is without it at once.

### FA-03 The Favourites filter
1. Make two hikes far apart favourites (e.g. one near Grindelwald, one in Ticino); Filters → **Favourites**.
2. Turn it off, or tap Clear.

**Expected:** with it on the button at the foot says 2 hikes, and the map and the list have only those two; the other filters still apply
on top. Off, or Clear, everything is back.

### FA-04 No favourites yet
1. With no favourite, open Hikes → **Favourites**; then All, and turn on **Favourites** in Filters.

**Expected:** "No favourites yet.", with how to add one; with the filter no hike on the map or in the list, and **Clear search and filters**.

### FA-05 Kept, and in other tabs
1. Make a hike a favourite; reload the page.
2. Open Walter in a second tab; take it away in the first; look at the second.

**Expected:** after the reload it's still a favourite (card, list, map). The second tab follows the first, without a reload.

### FA-06 The filter in a link
1. With the Favourites filter on, copy the address (it has `fav=1`); open it in a private window.

**Expected:** the filter is on; the private window has no favourites, so it lists none (a link carries the
filter, not the favourites).

### FA-07 Favourites whatever the filters (regression)
Regression: with a filter on, Favourites left out the favourite rides that didn't match it.
1. In Cycling make a ride a favourite and mark it as ridden.
2. Filters: turn on **Hide ridden** and another filter it doesn't match; look at the list, then at **Favourites**.

**Expected:** it isn't in the list, but still in Favourites, and in its group Ridden.
