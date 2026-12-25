# Wording and accessibility

How Walter speaks and how everyone can use it, gathered from the other files.

## Words

- **For people out on their day**, not the data's: "Slopes over 30°", "Rest zone, binding", "Whole day, door to door",
  "Above fog", "No stop within 1.5 km of the start". No layer ids, no model names in a label (the sources go in the
  legend and ☰ Walter → Data).
- **Short, plain, British English**: "favourite", "colour", dates "Wed 23 December", numbers in Swiss style
  ("2’300 m", `toLocaleString('de-CH')`), times 24 h ("08:15").
- **A button says what it does**: "Clone to My Hikes", "Close the loop: back to the start", "Give it a name first",
  "Open this search on sbb.ch"; a disabled one says why on hover.
- **The app's names are the same everywhere**: a layer's name in the drawer, the dock, the editor and the legend
  (`tiles.tsx`); a mode's in the bar ([mode.md](mode.md)).
- **Empty and error texts say why and what to do** ([states.md](states.md)).
- **The data's own credits** where its licence asks: photos, the map (with each provider in ☰ Walter → Data), the
  texts ("Text: SchweizMobil").

## Accessibility

- **Every button has a name**: an icon-only one's label is its tooltip and what a screen reader says (`aria-label` =
  `title`, or `data-tip` in the dock).
- **Roles say what it is**: a toolbar (the dock, the mode bar, the chips), a switch (a layer row), a radio group (the
  base maps, the activities, the connections), a dialog (popovers, dialogs, the photo), pressed and expanded states
  (`aria-pressed`, `aria-expanded`).
- **The keyboard reaches everything**: Escape closes ([closing.md](closing.md)), the panorama turns with the arrow
  keys, Edit undoes with Ctrl+Z, ranges are native inputs; a field keeps its own keys.
- **A finger's target** on a touch screen ([phone.md](phone.md)).
- **Reduced motion is respected**: no Animate map switch in the dock's Layers (the map stands still), no Play in Preview, no transitions.
- **Colour is never alone**: a dash tells the kind of route, a dot under a dock icon says on, the forecasts' bars keep
  their place in the calendar, the legend names every colour ([legend.md](legend.md)).
- **What changes is announced** where it matters: the hour picked (`aria-live`), a panel's content, the picking bar.
