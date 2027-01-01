# Links and sharing

A link opens Walter as it was seen: the same hike, map and layers. The code is `shared/deeplink.ts` (the map, the layers, a shared hike), `search/filters.ts`, `trailFilters.ts` and
`rideFilters.ts` (the filters), `app/link.ts` (what's read once) and `app/useLinkHistory.ts` (the address kept up to date).

## What a link keeps

All in the hash:

| Key | What |
| --- | --- |
| `stage=5.05`, `route=5` | the hike open, its whole route shown |
| `trail=…` | the ski trail or sledge run open |
| `ride=cycling.1` | the cycling (`mtb`, `skating`) route open, by its number; `cycling.1.2`: its stage 2 |
| `rev=1` | that hike or ride with its start and end swapped |
| `hike=lon,lat/…&name=…` | a shared hike: its points and its name ([my-hikes.md](my-hikes.md)) |
| `map=zoom/lat/lon[/bearing/pitch]` | where the map looks |
| `base=`, `ov=`, `3d=1`, `routes=0` | the base map, the layers on, 3D, the activity's routes hidden. `ov=` alone is on the usual base map |
| `activity=` | the activity |
| `mode=preview` | the Flyover |
| `wxd=` | the hiking day |
| `q=`, `km=`, `fit=`, `canton=`, `fav=1`…, `tk=`, `tkm=`… | the filters, only what differs from none; the ski trails' start with `t` |

## Rules

- **Shareable state is in the link, the visitor's own isn't**: no unsaved drawing, settings, start station, plan, favourites or hiked marks (Favourites in a link goes by those of whoever opens it).
- **A link wins over this browser** (its activity, its layers), for that visit.
- **Old links still open**: old ids find their new ones. What there is no more is dropped, never an error; when that changes what's found (the weather, fog and snow filters before 1.0), **a notification says so**.
- A link opened on a hike skips the first visit's question.
- The address follows as the visitor goes (replaced, not a new entry each move); a card and the Flyover get an entry of their own, so Back closes them.
- **A new piece of shareable state gets a key**: short, not already taken, written only when it differs from the default, read leniently.

## Sharing

- **On a phone or tablet: the picture and the link**, by the share sheet (the text in the picture's place where it can't be sent). **On a computer, also one with a touch screen: the text and the link**, copied ("Link copied"). The same for a card's **Share** and for **Share the day**. One of My Hikes' link holds the hike itself; if it can't be copied it's shown, to copy by hand.
- **One picture for all that's shared** (`web/src/sharing/picture.ts`): the name, the map, credited on it, the figures and the profile. What it runs on and its traffic stay on the card.
- **Share the day**, in Go?: the same picture with the overview, the connections, and **what Go? warns of, never left out**. In the app's light or dark look. Its text says the day, the times and the warning too; without the times yet (no start station) the picture is the hike's, and that text goes with it.
- Other ways out (their addresses are in `web/src/xlinks/`, a file per service): SchweizMobil ↗, SBB ↗, MeteoSwiss ↗ (the website: its app opens no forecast from a link), Add to calendar, Export GPX.
