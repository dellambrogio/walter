# User journey

Most hiking apps treat planning as finding a line on a map. In practice, a hiker in Switzerland isn't choosing a route — they're committing to a **day**: whether the ridge is above the fog, whether the last train still gets them home, whether a trail is closed or under avalanche risk, and whether the climb fits their legs and the daylight.

Walter collapses those separate tabs into one continuous decision loop, directly on the map.

## The loop

```mermaid
flowchart LR
    O["1. Orient"] --> D["2. Discover"]
    D --> V["3. Verify"]
    V -->|"not quite"| D
    V -->|"tweak it"| A["4. Adapt"]
    A --> V
    V -->|"commit"| G["5. Go & return"]
    G -.->|"next weekend"| O
```

The journey is rarely linear. Good UX here means moving between **Discover**, **Verify**, and **Adapt** without losing map context, resetting filters, or forcing the user to rebuild their mental model.

## 1. Orient

**Question in the user's head:** *What kind of day is it, and where is it worth going?*

- **Actions:** Opens Walter, dismisses (or skims) Welcome on a first visit, confirms the **activity** and **hiking day** in the dock, optionally toggles a quick condition layer (sea of fog, clouds, wind, snow depth, avalanche danger, sunlight).
- **Walter's role:** Make the whole country legible at a glance. Base map, relief, and forecast layers should answer "where is the sun / fog / snow?" before the user types a single word.
- **Key friction:** Choice overload. Too many layers on at once obscure the terrain; defaulting to a calm map with progressive disclosure keeps the first five seconds obvious.
- **Success:** Within ~10 seconds, the user knows which day and region feel promising.

## 2. Discover & narrow

**Question in the user's head:** *What fits my time, legs, and starting point?*

- **Actions:** Uses the **search bar** for a place or route, picks a **filter preset** (Easy going, Good workout, Big day, or one saved) or sets the **filters** in their drawer (distance, time, ascent, fitness, technique, journey time from their start station, Favourites), pans/zooms the map, checks clusters and route numbers.
- **Walter's role:** Keep filtering fast and reversible. Results and map stay synchronized; when the results list is closed, the active **filters pill** preserves awareness of what's hidden so the map never feels mysteriously empty.
- **Key friction:** Silent over-filtering (zero matches with no obvious culprit) and journey-time latency when live timetable queries are slow.
- **Success:** A shortlist of 2–3 plausible hikes, visually anchored on the map.

## 3. Verify & commit

**Question in the user's head:** *Is this actually a good idea on this specific day?*

- **Actions:** Opens a **Stage** panel and works through the evidence in descending order of deal-breakers:
  1. **Effort & shape:** Stats and **elevation profile** (hovering syncs the point to the map).
  2. **Conditions:** **Weather** by day and hour, plus live **Webcams** (including full-screen carousel to check surrounding valleys) and **Viewpoints** (panorama).
  3. **Safety & passability:** Trail **closures and detours**, slopes over 30°, wildlife areas, guardian dogs, and **avalanche danger / accidents** in winter.
  4. **Logistics:** Public transport **connections there and back** on the chosen hiking day, the full-day plan, and the trip line on the map.
  5. **Spatial sanity check:** **3D terrain**, **Look at** (eye-level peak identification), and **Flyover** to fly along the route in 3D.
- **Walter's role:** Turn fragmented official data (swisstopo, SchweizMobil, MeteoSwiss, SLF, transport.opendata.ch, OJP) into a single coherent verdict — without hiding the source or pretending uncertainty doesn't exist.
- **Key friction:** Switching between panels (stage → webcam → closure → back) losing the selected hike, or stale/unreachable live APIs breaking confidence. Every secondary inspection needs a crisp one-click return path and clear loading/error states.
- **Success:** The user reaches a confident **go**, **pick another day**, or **adjust the route**.

## 4. Adapt or author

**Question in the user's head:** *Can I make this route fit me better?*

- **Actions:** Switches to **My Hikes** to draw a custom route on the hiking trails, adjust points, route around a closure, or connect different stops. Saves it in the browser, stars favourites, or **shares it as a link** with friends.
- **Walter's role:** Give custom hikes first-class parity with official SchweizMobil stages — same elevation profile, weather, transit, and sharing — so adapting a plan doesn't feel like leaving the app for a worse tool.
- **Key friction:** Losing work mid-edit, unclear snapping vs. free drawing, or sharing a link that fails to reconstruct the exact plan for the recipient.
- **Success:** A personalized, shareable day plan in a couple of minutes.

## 5. Go & return

**Question in the user's head:** *What do I need on the morning of, and how do I come back next time?*

- **Actions:** Re-opens the saved or shared link (often on a phone) to double-check the morning webcam, fog height, and first connection. After the hike, returns next weekend with **Favourites**, saved **My Hikes**, and remembered start station/settings already in place.
- **Walter's role:** Stay instant and self-contained. No account wall, no server round-trip to remember who the user is — browser-local state plus URL-encoded sharing makes the app effortless to return to and zero-friction to forward.
- **Key friction:** Desktop-to-mobile gap (planning happens on a big screen; sanity-checking happens on a phone with spotty signal). Panel sheets, touch controls, and clear attribution/data freshness timestamps matter most here.
- **Success:** Low-effort repeat habit: "check Walter" becomes the default step before packing a bag.

## Cross-cutting principles

- **Map is the anchor:** Panels, drawers, and carousels float *around* the map and always offer a clear path back to it. Never strand the user in a modal dead end.
- **Day-first, not just route-first:** Distance and grade are static; weather, closures, daylight, and timetables are *when* questions. The hiking day selector should propagate consistently across the UI.
- **Progressive depth:** Casual hikers get a clean route, profile, and forecast. Experienced hikers can pull in 30° slopes, snow depth, fresh snow, gusts, canopy, and avalanche danger without cluttering the default view.
- **Honest live data:** External feeds can lag or fail. Show when forecast runs and stations are loading or unavailable, and distinguish modelled data (e.g., ICON-CH1/CH2) from observed data (stations, webcams).
- **Zero-account ownership:** Favourites, settings, and My Hikes live in the browser; sharing works through links. Lower friction in, zero lock-in out.

## Where the journey still hurts (watch list)

- **Confidence at a glance:** A hike's panel warns of closed trails, avalanche danger from level 3, snow and finishing after sunset, but users still have to add the weather themselves to get a single "go / caution / skip" read.
- **Cross-device continuity:** Because state is local-first, moving a shortlist from laptop to phone relies on sharing links rather than automatic sync.
- **In-the-field fallback:** Walter shines during planning and morning checks; poor mountain reception makes lightweight offline/handoff options (e.g., GPX or saved essentials) high-leverage.
- **First-run discovery:** Power features like Look at, Flyover, and full-screen webcam/viewpoint carousels are genuinely differentiating, but easy for a first-time visitor to miss.
