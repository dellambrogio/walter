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

- **Actions:** Opens Walter, picks an **activity** and a start station in the Welcome on a first visit (or skips it), then looks at the map in 3D. Optionally opens **Conditions** and picks a day, an hour and what to see: weather, sun, shadow, clouds, fog, snow, fresh snow, avalanches, wind.
- **Walter's role:** Make the whole country legible at a glance. Base map, relief, and forecast layers should answer "where is the sun / fog / snow?" before the user types a single word.
- **Key friction:** Choice overload. Too many layers on at once obscure the terrain; defaulting to a calm map with progressive disclosure keeps the first five seconds obvious.
- **Success:** Within ~10 seconds, the user knows which day and region feel promising.

## 2. Discover & narrow

**Question in the user's head:** *What fits my time, legs, and starting point?*

- **Actions:** Two ways. **By the hike**, in the tab Hikes: the **search** for a place or route, a preset (Easy going, Good workout, Big day), the **Filters** (length, time, ascent, fitness, technique, distance from the start station, Favourites), a canton, or the sort (Best views, Nearest, Shortest, Longest); or on the map, by its cantons' bubbles and route numbers. **From a few**, in the tab Plan: three **suggested hikes**, the favourites and those near the station ([scores.md](scores.md)).
- **Walter's role:** Keep filtering fast and reversible. Results and map stay synchronized; a **notification** on the map says what narrows the hikes, with × to clear it, so the map never feels mysteriously empty.
- **Key friction:** Silent over-filtering (zero matches with no obvious culprit) and travel times in the lists that are only estimates, as the timetable can't be asked for every hike.
- **Success:** A shortlist of 2–3 plausible hikes, visually anchored on the map.

## 3. Verify & commit

**Question in the user's head:** *Is this actually a good idea on this specific day?*

- **Actions:** Opens the hike's **card**, then its button **Choose a day** or **Plan for** the day (Where, Day, Travel, Go?), and works through the evidence in descending order of deal-breakers:
  1. **Effort & shape:** The figures on the card, and in its Details the **elevation profile** (pointing at it shows the spot on the map).
  2. **Conditions:** **Weather** by day and hour in the plan, plus live **Webcams** and **Viewpoints** on the map, full screen with the closest ones each way.
  3. **Safety & passability:** The step **Go?**: closures, snow, wind, daylight and, in winter, avalanche danger; what isn't known is said. On the map: slopes over 30°, wildlife areas, guardian dogs, avalanche accidents.
  4. **Logistics:** The step **Travel**: public transport there and back on the day; then, in **Go?**, the day by the hour, with the trip on the map.
  5. **Spatial sanity check:** The map in **3D**, the **Panorama** (the view from a point, with the peaks' names), and **Flyover** along the route.
- **Walter's role:** Turn fragmented official data (swisstopo, SchweizMobil, MeteoSwiss, SLF, transport.opendata.ch, OJP) into a single coherent verdict — without hiding the source or pretending uncertainty doesn't exist.
- **Key friction:** Switching between cards (hike → webcam → closure → back) losing the selected hike, or stale/unreachable live APIs breaking confidence. Every secondary inspection needs a crisp one-click return path and clear loading/error states.
- **Success:** The user reaches a confident **go**, **pick another day**, or **adjust the route**.

## 4. Adapt or author

**Question in the user's head:** *Can I make this route fit me better?*

- **Actions:** Opens **My Hikes**, in the tab Hikes, and **New hike** to draw a route on the hiking trails, adjust points, route around a closure, or connect different stops. Saves it in the browser, stars favourites, or **shares it as a link** with friends.
- **Walter's role:** Give custom hikes first-class parity with official SchweizMobil stages — same elevation profile, weather, transit, and sharing — so adapting a plan doesn't feel like leaving the app for a worse tool.
- **Key friction:** Losing work mid-edit, unclear snapping vs. free drawing, or sharing a link that fails to reconstruct the exact plan for the recipient.
- **Success:** A personalized, shareable day plan in a couple of minutes.

## 5. Go & return

**Question in the user's head:** *What do I need on the morning of, and how do I come back next time?*

- **Actions:** Re-opens the saved or shared link (often on a phone) to double-check the morning webcam, fog height, and first connection. After the hike, returns next weekend with **Favourites**, saved **My Hikes**, and remembered start station/settings already in place.
- **Walter's role:** Stay instant and self-contained. No account wall, no server round-trip to remember who the user is — browser-local state plus URL-encoded sharing makes the app effortless to return to and zero-friction to forward.
- **Key friction:** Desktop-to-mobile gap (planning happens on a big screen; sanity-checking happens on a phone with spotty signal). The cards, touch controls, and clear attribution/data freshness timestamps matter most here.
- **Success:** Low-effort repeat habit: "check Walter" becomes the default step before packing a bag.

## Cross-cutting principles

- **Map is the anchor:** On a phone cards and sheets come up over the map, in a wide window they are in a column beside it; all offer a clear path back to it. Never strand the user in a modal dead end.
- **Day-first, not just route-first:** Distance and grade are static; weather, closures, daylight, and timetables are *when* questions. The plan's day holds for all its steps; Conditions has a day of its own, which Plan this hike takes over.
- **Progressive depth:** Casual hikers get a clean route, profile, and forecast. Experienced hikers can pull in 30° slopes, snow depth, fresh snow, gusts and avalanche danger without cluttering the default view.
- **Honest live data:** External feeds can lag or fail. Show when forecast runs and stations are loading or unavailable, and distinguish modelled data (e.g., ICON-CH1/CH2) from observed data (stations, webcams).
- **Zero-account ownership:** Favourites, settings, and My Hikes live in the browser; sharing works through links. Lower friction in, zero lock-in out.

## Where the journey still hurts (watch list)

- **Confidence at a glance:** Plan's Go? brings the weather, closures, avalanche danger, snow, wind and daylight together, but only once a hike is planned: the card alone says no more than what's closed today.
- **Cross-device continuity:** Because state is local-first, moving a shortlist from laptop to phone relies on sharing links rather than automatic sync.
- **In-the-field fallback:** Walter shines during planning and morning checks; poor mountain reception makes offline use high-leverage. A plan can be shared as a picture, a hike of one's own exported as GPX.
- **First-run discovery:** Power features like the Panorama, Flyover, and full-screen webcams and viewpoints are genuinely differentiating, but easy for a first-time visitor to miss.
