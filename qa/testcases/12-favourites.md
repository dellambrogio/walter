# 12 Favourites

A stage's star (first in its mini dock, the bar just below its panel while it's open) makes it a favourite, kept in this browser (localStorage):
a ★ before it in the results list, a gold outline around it on the map from afar, from zoom 10 a star on its route number, and the **Favourites** chip (after Sunny)
shows only the favourites.

Needs, for all: a fresh profile (or ☰ Walter → Data → User data → Reset), Hiking.

### FA-01 Star a stage
1. Open a stage (e.g. ViaBerna 16, Grindelwald, First → Rosenlaui) from the results list; tap the star in the mini dock
   above the layer dock.
2. Close the panel; hover the stage on the map.
3. Open the results list.

**Expected:** the star is an outline ("Add to favourites") before, gold after ("Remove from favourites"). On the map the
stage has a gold outline around its line below zoom 10 (under the black outline while it's selected); from zoom 10 a gold star beside its
number instead, on every starred stage in view (a snowshoe trail without a number keeps the outline); its tip starts with "★".
In the list it has a gold ★ before the route name. Other stages have none.

### FA-02 Take the star away
1. Open the starred stage again; tap its star.

**Expected:** the star is an outline again; the gold outline or star on the map and the ★ in the list go at once.

### FA-03 The Favourites chip
1. Star two stages far apart (e.g. one near Grindelwald, one in Ticino); turn on **Favourites**.
2. With the Map area only chip off, look at the list; then turn Favourites off, or tap Clear.

**Expected:** with Favourites on the chip is pressed (red, its star gold), Clear shows; the map shows only the two
starred stages, the list only those two (My Hikes aren't listed: they have no star); the other filters still apply
on top. Off, or Clear, everything is back.

### FA-04 No favourites yet
1. With no stage starred, turn on **Favourites**; open the results list.

**Expected:** no stage on the map; the list says "No favourites yet: open a hike and tap its star."

### FA-05 Kept, and in other tabs
1. Star a stage; reload the page.
2. Open Walter in a second tab; take the star away in the first tab; look at the second.

**Expected:** after the reload the stage is still starred (panel, list, map). The second tab follows the first: the
star, the ★ and the map's outline or star go there too, without a reload.

### FA-06 The chip in a link
1. With Favourites on, copy the link (it has `fav=1`); open it in a private window.

**Expected:** the chip is on; the private window has no favourites, so it shows "No favourites yet" (a link carries the
chip, not the stars).
