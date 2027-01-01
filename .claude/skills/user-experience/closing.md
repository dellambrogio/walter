# Closing

How the visitor gets out of whatever is open.

## On a phone: the handle

- **What's opened has a handle at its top and no ×** (`shared/Handle.tsx`, `useHandle.ts`): a sheet, a card, a closure, a full screen view. It follows the finger; let go early, it springs back.
- **Dragged down it closes.** A card open whole folds to its short one first; dragged past half its height it closes at once. A tap on the handle closes too, or folds and unfolds a card.
- **Explore**, tapped again on the map, closes the one on top.
- **Back** closes one thing at a time, the last one opened: a page of the menu, the menu, then the card. Walter is never left before all is closed.
- What isn't opened over something keeps its ×: a notification, the search's text.

## In a wide window: × and Escape

- A × at the top right, named for a screen reader ("Close webcam"): the class `pill`, with `CloseIcon`. Inside the content (clears a field) it's `disc inner`. A new × gets the class, not a style of its own.
- **Escape closes one thing, the one on top**: a full screen view, a page or a sheet (one opened from another goes back to it, as ‹ does), in a wide window the weather's layers over a webcam's or a place's card, then the card. The inner ones take the key first (`defaultPrevented`, `stopImmediatePropagation`).
- **Never while typing**: the field keeps its Escape.
- A click beside a sheet closes it; one beside a card doesn't, as the map stays usable.

## Rules

- **Nothing closes more than itself**, and what was under it is as it was: the list where it was scrolled to, the plan at the same step.
- **Drawing is left only by Cancel**, not by a swipe.
- **The next days**, in Weather without a day, has no handle and no ×: it goes once a day is picked, or with the tab ([layers.md](layers.md)).
- **A hike's card closed (×, its handle, Escape, Back) deselects the hike**, as the × beside it in Plan does, where the page stays, in Where, and the × of its bar in Weather; the day is kept. **Only its card goes, the hike still selected and marked on the map,** when something else opens over it, on a tap on the map where there's nothing, with Explore tapped again, and with Back or Escape in Plan or Weather, where the card isn't seen.
- **What asks first**: only losing work or data (an unsaved hike, deleting one, Reset). Nothing else confirms.
