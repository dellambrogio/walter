# Links and sharing

A link opens Walter as it was seen: the same hike, map and layers. The code is `app/src/ui/shared/deeplink.ts` (the
map, the layers, a shared hike, the history), `search/filters.ts` and `search/trailFilters.ts` (the filters), and the
URL kept up to date in `app/src/ui/app/useLinkHistory.ts`.

## What a link keeps

All in the hash, only what differs from the defaults:

| Key | What |
| --- | --- |
| `stage=5.05`, `route=5` | the stage open (Detail), its whole route shown |
| `rev=1` | that stage with its start and end swapped |
| `trail=…` | the ski trail or sledge run open |
| `ride=cycling.1` | the cycling (`mtb`, `skating`) route open, by its number; `cycling.1.2`: its stage 2 |
| `hike=lon,lat/…&name=…` | a shared hike: its points and its name ([my-hikes.md](my-hikes.md)) |
| `map=zoom/lat/lon[/bearing/pitch]` | where the map looks (bearing and tilt only when turned or tilted) |
| `base=`, `ov=`, `3d=1` | the base map, the overlays on, 3D |
| `activity=` | the activity ([activity.md](activity.md)) |
| `mode=preview` | The Flyover, once its route is in |
| `wxd=` | the hiking day |
| `q=`, `km=`, `fit=`, `fav=1`…, `tk=`, `tkm=`… | the filters ([search.md](search.md)); the trails' start with `t` |

## Rules

- **Shareable state is in the link, the visitor's own isn't**: no unsaved drawing, no Edit, no settings, no start
  station, no stars or stages done (Favourites and Hide hiked in a link go by those of whoever opens it).
- **A link wins over this browser** (its activity, its layers), for that visit; without one, the browser's own choices.
- **Old links still open**: old ids find their new ones (`summer`, `winter`, `mtb`, `skating`, `sledging`; `preset=`,
  `mode=` for the activity); a key that's gone is ignored, never an error.
- **A link opened on a stage or a hike** skips the Welcome dialog ([dialog.md](dialog.md)).
- **The URL follows as the visitor goes** (replaced, not a new history entry each move); a panel and Preview get an
  entry of their own, so Back closes them ([closing.md](closing.md)).
- **A new piece of shareable state gets a key**: short, not already taken (`ov` is the overlays', hence `pt` for
  public transport), written only when it differs from the default, read leniently.

## Sharing

- **Share** (a hike's mini dock, one of My Hikes): the phone's share sheet where there is one, else the link copied
  ("Link copied" beside the button). A stage's link is the page's as seen; one of My Hikes' holds the hike itself.
- **Before a hike's link, its text**: name, km · time · ascent · descent (a winter trail's type first, "Snowshoe"), the hiking day in the list's words ("Wed 30 Dec: ⛅ Partly sunny, −4…5 °C · 72 cm snow"), the panel's warning
  if there is one ("Not advised: trail closed"), never left out, and the plan's trains (`sharing/share.ts`, `sharing/shareDay.ts`).
- **On a phone, its picture instead of the text**, only the link with it (`sharing/shareCard.ts`): the name and a small map of Switzerland on Walter's red, the length, the day, the day in
  three columns, the connection there, the hike's profile with when it starts and ends, and the connection back (it waits up to 2.5 s for the timetable), the warning. Always in the dark look.
  Under a hike's profile, its weather by the hour as a bar in the plan's colours, each named (`sharing/weatherStrip.ts`), from the hike's start to its end; without a plan from 9:00, the times then beside it. None without an hourly forecast. A ride's or a stage's too, with the day's line above (the day picked, else today); not a whole route's with stages, which takes days.
  A cycling, mountain bike or skating route's has its surface and its traffic as bars under the profile (`sharing/rideShare.ts`), on its scale, with
  the share of each; a whole route with stages says how many in place of the time. The copied text says the same in words.
- One of My Hikes' link can't be copied: it's shown in a field, selected, to copy by hand, its details opened if folded.
- Other ways out: SchweizMobil ↗, SBB ↗, Add to calendar ([trip.md](trip.md)), Export GPX.
