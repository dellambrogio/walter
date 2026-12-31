# App Capture Script

**Outdated:** it (and `record.mjs`) clicks through the version before 1.0, with its dock, so it no longer runs on the site. The video and the GIF show that version too.

- **Output:** `media/artifacts/walter.mp4` (1280×800, 15 fps) & `media/artifacts/walter.gif` (720 px, 6 fps)
- **Source:** `https://heywalter.ch/` (fresh headless Chrome, dark scheme)
- **Playback:** 1.5× faster than recorded (~50 s recorded → ~33 s final)

## Preconditions
- **Start station:** **Zürich** (so public transport connections and the day plan are populated).

## Goal
Lead with what makes Walter unique: **3D terrain, live weather layers, full day planning, flyover, and sharing** — across multiple activities, starting from the suggestion of the day instead of a long search flow.

## Scenes

### 1. Multiple activities & suggestion of the day (~7 s)
- **Start:** Full Switzerland view, Welcome panel dismissed.
- **Actions:** Quickly cycle the activity switcher (e.g. hiking → biking → winter/snow) to show the map adapts → return to hiking → click the **Suggestion of the day** to open a featured route directly.
- **Shows:** Multi-activity support and an instant starting point without typing a search.

### 2. 3D terrain front and center (~7 s)
- **Actions:** Switch **3D terrain** on right away → smooth `easeTo` orbiting the route below dramatic Alpine peaks (`pitch: 55–60`, sweeping bearing) with the elevation profile visible.
- **Shows:** Walter's core differentiator — real 3D Swiss terrain with the route draped on it.

### 3. Weather in 3D: fog, clouds, rain & sunny (~12 s)
- **Actions:** Open the **Weather** popover → toggle **Fog** (scrub a few hours ahead so the sea of fog moves around the peaks) → toggle **Clouds** (clouds & rain) → toggle **Sunny** (show sunny areas over the terrain) → close popover.
- **Shows:** Seeing where the trail breaks above fog, clouds, and rain — and where it's sunny — up to 5 days ahead.

### 4. Planning overview: transport + hike + weather (~9 s)
- **Actions:** Open the route's **day plan / overview** showing public transport connections there and back, hike stats & elevation profile, and hourly weather side by side → pause long enough to read the whole day at a glance.
- **Shows:** Everything needed for one day out in one view (no juggling four apps).

### 5. 3D flyover (~9 s)
- **Actions:** Start the **flyover** → let the camera glide smoothly along the route over the 3D terrain for a memorable hero sequence.
- **Shows:** Previewing the whole hike from above before you go.

### 6. Share as an image (~6 s)
- **Actions:** Open **Share** → show the generated share image preview (route, stats, map) → hold cleanly on the final frame.
- **Shows:** One-tap sharing of the planned hike as a clean image.

---

## Intentionally left out (to keep it punchy)
- Full search typing flow (replaced by **Suggestion of the day**)
- Drawing & saving a custom hike (*My Hikes*)
- Trail closures click-through (can be re-added later if a closure is visually prominent)
