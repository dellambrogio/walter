# Closing: Escape, ×, Back

How the visitor gets out of whatever is open. Each element's own way is in its file; this is the order between them.

## Escape, innermost first

One Escape closes **one thing, the one on top**, and stops there. Roughly innermost first:

1. **A popover or menu**: a dock popover ([dock.md](dock.md)), the filter chip's, the Filters drawer's presets, the activity switch's, ☰ Walter's, a hike's stops, a trip's connections or lunch in the Plan ([trip.md](trip.md)),
   the icon gallery in the Activities dialog.
2. **A photo** in the viewer ([photos.md](photos.md)), or a webcam or a panorama full screen ([panel.md](panel.md)).
3. **A dialog** ([dialog.md](dialog.md)).
4. **A drawer**, Layers, Legend, My Hikes or Filters ([layers.md](layers.md), [legend.md](legend.md),
   [my-hikes.md](my-hikes.md), [search.md](search.md)); one hidden behind a panel leaves the key to it.
5. **The mode**: Edit (asking first with unsaved changes), Preview, the Panorama ([mode-bar.md](mode-bar.md),
   [panorama.md](panorama.md)).
6. **A panel**, in Navigation ([panel.md](panel.md)).

- How: the inner ones listen in the capture phase and stop the key (`stopImmediatePropagation`); the mode bar leaves
  a key already taken (`defaultPrevented`). A new element that closes on Escape does the same, at its place in this
  order.
- **Never while typing** in a field (the search, a name): the field keeps its Escape.

## The ×

- Every panel, drawer, dialog and mode has one, in the same place (top right; a mode's at the bar's end), named for
  a screen reader ("Close details", "Close the legend", "Close the flyover").
- **Two looks for ×**, both classes in `styles/base.css`, in a button big enough for a finger. In a title bar or at a
  bar's end (closes the panel, drawer, dialog or mode): `pill`, an outlined pill with an icon in the text's colour (`CloseIcon`), white on dark red (`--main`) when pointed at with a mouse, joined with
  fold and full screen where there are any ([panel.md](panel.md)); over a picture full screen (a webcam, a viewpoint, a photo), white on see-through
  black, so it's seen over any picture. Inside the content (clears a field or the search, removes a row): `disc inner`, a dark
  grey disc with a red × (the lighter red, `#e2696c`, to be seen on it); on the red filter chip, a white disc. A new × gets the class, not a style of its own.
- A panel's × goes back to Navigation; a mode's leaves the mode; nothing closes more than itself.

## Other ways

- **A click outside** closes a popover, a menu and a dialog (not Welcome: [dialog.md](dialog.md)); never a panel or a
  drawer (the map stays usable under them).
- **A click on nothing** on the map closes the stage open ([map.md](map.md)).
- **Dragged down** on a phone: the results' sheet ([search.md](search.md)).
- **The browser's Back** closes the panel opened in the page, and leaves the Flyover (each has its history entry); a link
  pasted in the tab loads afresh.

## Rules

- **What asks first**: only losing work or data (an unsaved hike, a hike, an activity, a filter preset, Reset). Nothing else confirms.
- **Back to where it was**: a dialog to the mode it opened over, a hike opened from My Hikes to the list, Preview to
  the map as it was.
