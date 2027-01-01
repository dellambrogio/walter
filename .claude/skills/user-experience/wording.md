# Wording and accessibility

## Words

- **For people out on their day**, not the data's: "Slopes over 30°", "No stop near the start". No layer ids, no model names in a label (the sources are in the menu → Data).
- **Short, plain, British English**: "favourite", "colour", dates "Wed 23 December", numbers in Swiss style (`toLocaleString('de-CH')`), times 24 h ("08:15").
- **As few as they can be**: a figure in bold and one word under it, no "about" or "from Zurich HB" where a word like "travel" says it. No hint that says what the button already does.
- **A button says what it does**, in words beside its icon: "Choose a day", "Mark as hiked", "Share the day".
- **The same name everywhere**: a layer's on its tile and in the legend; hike, ride and ski trail each by its own word ("Deselect this ride", "Mark as ridden").
- **The data's own credits** where its licence asks: photos, the shared picture's map, the texts ("Text: SchweizMobil").

## Accessibility

- **Every button has a name**: an icon-only one's is its `aria-label`. So does a handle ("Close webcam", "Show more").
- **Roles say what it is**: a dialog (a sheet), pressed and expanded states (`aria-pressed`, `aria-expanded`), what changes (`aria-live`, `role="status"`).
- **The keyboard reaches everything**: Escape closes ([closing.md](closing.md)), the arrow keys turn a panorama and go from webcam to webcam, Ctrl+Z undoes while drawing.
- **A finger's target**: 44 px.
- **Reduced motion is respected**: no transitions, no Play in the Flyover.
- **Colour is never alone**: a figure, a word or a dash says it too, and the legend names every colour.
- **Text grown by the visitor** wraps; nothing is cut off at 320 px.
