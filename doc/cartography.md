# Cartography

Everything Walter draws on the map, flat (2D). To see it live, drawn by the app's own layers with sample data, open the app at `#cartography`:

- locally (`just dev`): http://localhost:5173/#cartography
- on the site, once deployed: https://heywalter.ch/#cartography

The page is linked from nowhere in the app, but it isn't protected: whoever has the address can open it.
Each symbol and line is shown at zooms 8, 11 and 14, at its size on the map; the buttons at the top put them on another base map.

Its code is in `app/src/dev/cartography/`: a new symbol, line or area goes in `samples.ts` (a test fails until every flat layer has a sample) and in the list below.
The rules for how things should look are in the cartography skill (`.claude/skills/cartography/`); the interface's elements are in [user-interface.md](user-interface.md). The paths are under `app/src/`.

## Lines

| Line | How it looks | Code |
| --- | --- | --- |
| **Routes** | SchweizMobil's: national, regional and local in greens, darker and wider the higher; accessible dark green, dashed; snowshoe old rose; winter hiking pink, dashed. White casing on the solid ones, the number in a box from zoom 10. | `layers/stages.ts`, `ui/shared/levels.ts` |
| **Favourite, hovered, selected** | A gold outline from afar, from zoom 10 a star on its number (without one, the outline stays); wider; a dark outline, with a halo along its whole route, and dashed white where it isn't walked. | `layers/stages.ts` |
| **Hiking trails** | Yellow, red and blue by grade, as signposted; outline and width by base map (on the pale ones only the yellow has an outline). From zoom 11. | `layers/trailLines.ts` |
| **Cycling, mountain bike, skating routes** | SchweizMobil's, in the colours of its own map: blue, orange-brown, violet. Unpaved stretches dashed, single trails in short dashes, those by bus, train or lift in sparse ones. From zoom 7. | `layers/sports.ts` |
| **Snow trails** | Cross-country turquoise; sledge runs brown, dash and dot; the picked one dark. From zoom 8. | `layers/sports.ts` |
| **Lifts** | Black on white, chairlifts dashed; a ring per station from zoom 10. | `layers/lifts.ts` |
| **My Hikes** | Magenta: dashed when saved, solid while drawn, short dashes while a point is dragged, thin dots for the walk from the stop. | `layers/myHikes.ts` |
| **The trip there and back** | Striped with white, in the stop's colour: train red, bus yellow, boat and tram blue, funicular near black, lift black with its cabins. On foot dotted, a ring at each change. | `layers/trip.ts` |

## Symbols

| Symbol | How it looks | Code |
| --- | --- | --- |
| **Public transport stops** | A white sign on a square of the kind's colour, the train stations larger. Stations, lifts and piers from zoom 10, trams and buses from 12. | `layers/stops.ts` |
| **Car sharing** | A red dot, from zoom 12 a white car on a red square. | `layers/carSharing.ts` |
| **Webcams** | A video camera, violet: white on the dot when it opens here, outlined with an arrow when it opens its own page. The best first. | `layers/webcams.ts` |
| **SAC huts, cross-country centres** | A hut before a peak on brown; a skier on grey-blue. | `layers/sacHuts.ts`, `layers/centres.ts` |
| **Places** | A white sign on a dot of its family's colour: brown to sleep and eat, blue for water, violet to see, green to rest outdoors, grey-blue for services. Each from its own zoom; the minor ones a plain dot before zoom 12. The best viewpoints first. | `layers/places.ts`, `layers/signs.ts` |
| **Weather** | The day's sky over its highest temperature. | `layers/weather.ts`, `layers/weatherSymbols.ts` |
| **Wind** | An arrow the way it blows, longer when stronger. | `layers/wind.ts` |
| **Snow at the stations** | The depth in a dot, fresh snow in a badge with a +; the deeper, the darker. | `layers/snow.ts`, `layers/freshSnow.ts` |
| **Avalanche accidents** | A diamond with an exclamation mark, black where someone died. | `layers/avalanches.ts` |
| **Markers** | The hike's ends, a drawn hike's points and stops, the place found, the profile's point, photos, the panorama's wedge. | `ui/map/MapView.tsx`, `layers/myHikes.ts`, `ui/panorama/usePanorama.ts` |
| **What moves** | Vehicles, hikers, skiers, cyclists, mountain bikers and skaters along the picked route; the wildlife areas' animals. | `animations/vehicleSprites.ts`, `animations/wildlifeSprites.ts` |

## Areas

| Area | How it looks | Code |
| --- | --- | --- |
| **Avalanche danger** | The SLF's five colours, see-through, with the level as a number. | `layers/avalanches.ts` |
| **Snow depth** | Pale blue to dark violet, in the stations' classes. | `layers/snow.ts` |
| **Gusts** | Clear under 20 km/h, then one green-blue, the stronger the darker (yellow to red is the avalanche danger's). | `layers/wind.ts` |
| **Fog and overcast** | Grey, darker on the pale base maps and near white on the aerial one. | `layers/fog.ts`, `layers/fogTones.ts` |
| **Sunlight** | Warm yellow, stronger where the sky is clearer. | `layers/sunSpots.ts` |
| **Map tiles** | geo.admin.ch's own: canton borders, closures, slopes over 30°, wildlife areas, guardian dogs, parks, forest, tree types, vegetation height. | `layers/overlays.ts`, `layers/trails.ts` |
| **Base maps** | Imagery Base Map, Light Base Map, Winter Base Map, National Map, National Map Winter. | `basemap/basemaps.ts` |

## Drawing order

What is drawn over what is one list, `ui/map/layerOrder.ts`: the page shows it, topmost first.

## Not on the page

- 3D: terrain, buildings, the sea of fog, cables in the air, the vehicles' and birds' models.
- The animated clouds, rain, snow and storms (`layers/clouds.ts`), and the sun's shading and shadows (`layers/sunLight.ts`, `layers/shadow/`).
- Routes dashed under the trees, with Vegetation height on (`layers/canopy.ts`).
