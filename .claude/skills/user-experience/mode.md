# Modes

Walter is always in one mode, which says what the visitor is doing and so what the screen offers them. The code is
in `app/src/ui/modes/` (`mode.ts`: the modes and what each allows; `ModeBar.tsx`: the [mode bar](mode-bar.md)).

| Mode | When | What it's for |
| --- | --- | --- |
| **Navigation** | Exploring the map: nothing opened, or a webcam, a place or a hut | Looking around: moving the map, searching, filtering, switching layers and the activity, opening what's under a click |
| **Search** | Using the search bar, the filter chips or the results: typing in the search box, the lens, a chip or the filters pill opens the results (`visible` in `search/FilterPanel.tsx`, `TrailFilterPanel.tsx`) | Finding a hike or a place: the search text, the chips (Map area only, Length, Time, Ascent…) and their popovers, the results list sorted and grouped (places, hikes); a result opens it on the map |
| **Detail** | After a click on a hike (a stage, a trail, a saved hike): its panel is open | Reading about that one hike: its profile, the weather, the connections, the photos; acting on it (favourite, share, Preview) |
| **Edit** | Drawing a hike: a new one, or a saved one after its pencil | Making the hike: adding, moving and removing points; Undo, Reverse, Clear, Save |
| **Preview** | Playing the whole hike as an animation along its route | Seeing the way: off a phone the Flyover, in 3D over the whole window; on a phone in 2D on the map, the clock and the light following ([mode-bar.md](mode-bar.md)) |
| **Panorama** | The view from a point: first picking it ("Click where the panorama looks from", Cancel), then a panel with a second map at eye level | Seeing what's visible from there: the peaks named; a click on the main map, or dragging the marker, moves the point, and the marker's wedge shows which way it faces |

## Rules

- **One mode at a time.** Preview wins over Edit (`modeOf`); a new mode starts only after the one before has ended
  (finished, saved or left), never on top of it.
- **Navigation is home.** Every other mode has a way back to it: Search the search bar's ‹ (Hide results), or on a
  phone dragging the results' sheet down; Detail and Edit their panel's ×, Preview the mode bar's
  ×, and for Edit and Preview **Escape** (unless typing in a field). Leaving Edit with unsaved changes asks first.
- **The mode bar says where you are.** Preview shows its name, its controls and its exit in a bar just
  above the dock; Edit its tools in one just below the hike's panel, which says it's editing; an open panel's mini dock (a hike's favourite, share, Preview) is just below the panel
  too, with no name and no exit (the panel has the ×); Navigation and Search show nothing above the dock.
- **Each mode allows only what fits** (`allows`):
  - Navigation: map clicks open what's under them; Draw, the Panorama and Preview can start.
  - Search: the map stays usable (moving it updates the results under Map area only); a result picked opens it
    (a hike goes to Detail, a place moves the map there) and, on a phone, closes the results and the keyboard, until the hike closes. Closed with
    filters set, a pill under the search box says how many and opens them again. On a phone the results are a
    sheet in the open panel's place (it's back when they close); the dock stays
    below it, and nothing floats over the results.
  - Detail: as Navigation; a click on another hike opens that one in its place.
  - Edit: map clicks add points (they don't open stages or places); the Panorama and Preview wait until the hike is
    done.
  - Preview: nothing else starts. The Flyover covers the app; on a phone the animation owns the map: nothing opens
    from a click, and the dock's Time follows the player.
  - Panorama: a map click moves the point instead of opening what's under it; the webcam, place, closure and My Hikes
    panels wait; Draw and Preview close it (it starts only from Navigation or Detail: a route's mini dock, a
    viewpoint's panel). It leaves by its ×, Cancel or Escape.
- **The dock stays put** in every mode (at most six icons: the activity, the hiking day, Time, Weather, Layers, and off a desktop Map view;
  [dock.md](dock.md)): the mode's own controls go in the mode bar, never in the dock.
- **A link keeps the mode** when it can be shared: Detail through the hike in the link (`#stage=…`), Preview through
  `mode=preview`; Edit is never in a link (an unsaved drawing is the visitor's own).

Search, Detail and Panorama aren't yet a `Mode` in `mode.ts`: Search is the results' `visible` in the filter panels
(seen in CSS as `.sidebar-cards.shown`), Detail is Navigation with a hike's panel open, Panorama
its own state (`usePanorama`: `active`, `picking`), checked by hand in `App.tsx` (`panorama.active`). A change that gives
either its own rules adds it there, with its `allows`.

## Not modes

These change the screen but leave the mode as it is:

- **Panels of a thing that isn't a hike** (a webcam, a place, a closure, a cross-country centre): Navigation, with a
  panel (a sheet on a phone).
- **A saved hike looked at, not edited**: Detail; its pencil goes to Edit.
- **Show whole route**: Detail, the stage's whole route drawn.
- **The Time button's Play** (the day's light hour by hour, `useLightPlay`) and the map's **Animate map**: things moving in
  whatever mode it is; the map stays usable, a tap on Time pauses.
- **The drawers** ([Layers](layers.md), [Legend](legend.md), [My Hikes](my-hikes.md)): beside the map, in any mode.
- **The dialogs** (Welcome, Settings, Activities, About, Data): modal over everything, closed with × or Escape, back to
  the mode they opened over.
