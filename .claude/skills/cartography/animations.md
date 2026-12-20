# Cartography: animations

What moves or changes on the map: moving vehicles and hikers, weather that changes through the day, fades and
transitions between states, and camera moves.

## 1. Animate only when motion says something

- Ask first why it should move. Animate only what a still map can't show as well: a trip's vehicles along the
  route, the wind, clouds through the day. Not to "look cool" (Harrower 2003).
- Motion is the strongest visual variable: it pulls the eye before colour, size or shape. So few things move at
  once, and only the figure. A moving thing goes on top of what stands still ([z-index.md](z-index.md), section 4).
- Background layers never move by themselves.

## 2. Keep it simple

- While something moves, readers notice less of everything else: sizes, colours against a legend, labels (the
  "disappearance" problem). Keep the frames simple: a quiet base map and few classes (Harrower 2003).
- Generalize what changes: filter, smooth, or reduce to 2 or 3 classes. Animated maps show patterns and their
  change, not exact values. Give the exact value on demand (a tooltip, a panel).
- Make small steps between frames, so the eye can follow. Use many in-between frames for a smooth change.

## 3. Transitions: match the change

- A change in the world that is continuous (a vehicle moving, clouds drifting, a forecast hour to hour) gets a
  smooth transition (tween, fade). A change that is abrupt (a layer switched on, a different day picked) may be
  abrupt or a short fade (Battersby and Goldsberry 2010).
- A smooth transition between two known states invents the values in between. Don't tween where that would show
  something false (data that jumps). Abrupt steps in unclassed data can be wrongly read as smooth too.
- Smooth transitions help the reader notice that something changed. Use a short fade when a layer's data changes,
  rather than a hard swap that can be missed (change blindness).
- Short and quiet for interface changes: fades of about 150 to 300 ms, camera moves of about 600 to 800 ms (as
  Walter's terrain pitch and fit-to-route moves do). Long moves tire, very short ones are missed.

## 4. Pace and time

- Speed matters for understanding. Pick it so the reader can follow, and keep it the same at every zoom on screen
  (Walter's vehicles keep a steady screen speed and never jump on zoom, then move at their natural speed from a
  zoom in).
- Exaggerate in time what's too short to see, as maps exaggerate a road's width: a brief event lingers and fades
  slowly (a "decay" image) (Harrower 2003).
- When the animation stands for time (a forecast, a timetable), show the time it's at, close to the map.

## 5. The reader is in control

- Readers become frustrated by, and do worse with, animations they can't control. Give a pause, play and step,
  and let them change speed where the animation is long (Harrower 2003).
- Controls are visible, small and familiar. Hidden controls aren't found.
- Respect `prefers-reduced-motion`: with it, nothing moves by itself, the map shows a still state that says the
  same thing (Walter's trip and clouds already do this, with `canAnimate()` and `reducedMotion()`). Also stop when
  the tab is hidden, and when the reader has paused.
- Blinking or pulsing to grab attention is for rare, short moments (a new warning, a feature just found), a few
  seconds and then still. Lots of it is annoying and impossible to ignore (Harrower 2003).

## 6. Performance

- An animation that stutters is worse than none. Use `requestAnimationFrame`, update only what moves, and lower the
  frame rate or stop on slow devices and when there's nothing on screen to move.

## Sources

- Harrower, *Tips for Designing Effective Animated Maps*, Cartographic Perspectives 44, 2003:
  https://cartographicperspectives.org/index.php/journal/article/download/cp44-harrower/pdf/2665. Disappearance,
  attention, complexity, confidence; simple frames, generalization, user control, decay images, few attention
  grabbers.
- Battersby, Goldsberry, *Considerations in Design of Transition Behaviors for Dynamic Thematic Maps*, Cartographic
  Perspectives 65, 2010:
  https://cartographicperspectives.org/index.php/journal/article/download/cp65-battersby-goldsberry/pdf/940.
  Tween, fade or abrupt; congruence with the kind of change; smooth transitions cue change.
- DiBiase et al. 1992 and MacEachren 1995, the dynamic variables (duration, rate of change, order, display date,
  frequency), as summarized in Penn State's GEOG 486, *Animated Maps*: https://courses.ems.psu.edu/geog486/node/916.
- The milliseconds in section 3 are Walter's own practice, not from the sources.
