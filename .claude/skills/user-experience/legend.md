# The legend

What the colours, lines and symbols on the map stand for, only for what's on the map now. The code is in
`app/src/ui/map/MapLegend.tsx` (the legend) and `app/src/ui/map/MapDrawers.tsx` (the drawers it shares with Layers and My Hikes).

## The drawer

- One of the **drawers on the right**, Layers, Legend and [My Hikes](my-hikes.md): the whole height of the screen, sliding in from the
  right edge over what's there. Closed, only their tabs show on the edge, halfway down ("Layers", "Legend", "My Hikes",
  written down them).
- **One open at a time**; its tabs ride on its edge, so the others are a click away. A tab, the drawer's **×** or
  Escape (not while typing in a field) closes it. **On a phone a tap on the map beside it does too**, and only that: nothing under the
  tap opens. Moving the map keeps it open.
- It **opens only when the visitor opens it**, never by itself (a day without a forecast says so inside it).
- **On a desktop, never hidden**: with a panel open (a hike, a trail, a centre, a webcam…) their tabs stay on the edge beside it, and an
  open drawer pushes the panel, its mini dock or Edit's bar and the [map buttons](navigation.md) to its left, covering none of them.
- **On a phone, the tabs stay above an open panel's sheet**, its card or half open; a drawer opened there slides over it, and closed the
  panel is still there. One open before the panel (My Hikes, a hike picked in it) steps aside and is back when the panel closes. Hidden
  over a whole sheet, a half one on a short screen (under 660 px), a closure's or the Panorama's, the results, Preview and a dialog.
- **On a tablet, or a phone on its side, only over the bare map**: hidden while a panel is open.
- Not a mode: open in any mode, the map stays usable ([mode.md](mode.md)).

## What it shows

Only a section for each thing on the map, top to bottom:

1. **The forecast's day and hour**, once, when the weather layers agree (else in each one's section; "No forecast"
   when there's none).
2. **The weather layers on**: Fog (under fog or a sea of fog, its top; overcast), Gusts (the bands in km/h, the wind's
   arrow), Clouds (rain, snow, cloud, thunderstorm, with the hour's highest), Sunlight; or why there's nothing (no
   forecast for that day).
3. **Routes**: the hike levels shown, the favourites' outline and star; My Hikes; the cycling, mountain bike and skating routes (paved, unpaved, single trail, by bus, train or lift), the snow trails; Lifts.
4. **Symbols**: the point layers on (stops, car sharing, webcams, huts, centres, places), each drawn as the map draws it.
5. **Weather**: the sky icons, and the number beside them (the day's highest °C).
6. **The overlays on**: Hiking trails, Wildlife areas, Swiss Parks, the geo.admin.ch layers (trail closures, route closures, slopes, guardian
   dogs, forest, tree types, vegetation), Snow depth, Fresh snow, Avalanche danger and this season's avalanche accidents.
7. **Scale**: the map's scale bar, kept up to date as the map moves (here, not on the map).
8. **The sources**: the weather models and their runs.

## Rules

- **It shows what the map draws**: its swatches, lines and icons come from the layers' own colours and images, never
  copies of them; a layer from geo.admin.ch gets geo.admin.ch's own legend (in English; one only in German is
  redrawn here in English). A new layer with colours or symbols gets its section.
- **Only what's on**: a layer switched off leaves no section; nothing on, nothing but the scale.
- **2D and 3D differ where the map does**: the fog's swatch is the 2D tile's colour in 2D, the sea of fog's in 3D.
- Words for people out on their day, not the data's ("Slopes over 30°", "Rest zone, binding").
