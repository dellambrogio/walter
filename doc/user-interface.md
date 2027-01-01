# User interface

Every kind of element in Walter's interface, and where its code is. To see them, open the app: `just dev`, http://localhost:5180/. How each one behaves is in the
user-experience rules (`.claude/skills/user-experience/`). The paths are under `web/src/ui/`.

There is no page with all of them, as `app/`, the interface before 1.0, has at `#ui` (`just dev-app`, http://localhost:5173/#ui): that one shows the old elements.

## The frame

| Element | What it is | Code |
| --- | --- | --- |
| **Splash** | Until the map is ready: the skyline turns red with each step of the start. | `shared/splash.ts`, `web/index.html` |
| **First visit** | What you are out to do and where you leave from, asked once; then the map tilts into 3D. | `mobile/FirstVisit.tsx` |
| **Shell** | The logo, the search, the tabs Explore, Hikes and Plan; in a wide window a column on the left. | `mobile/MobileShell.tsx` |
| **Map buttons** | Conditions, Layers and 3D, top right; North up while the map is turned. | `mobile/MobileShell.tsx` |
| **Zoom buttons** | + and −, in a wide window. | `mobile/ZoomButtons.tsx` |
| **Split bar** | In a wide window, between the list and what's opened under it: dragged, it gives either more room. | `mobile/SplitBar.tsx` |
| **Notification** | What just happened, or what holds for now; one at a time. | `notification/` |

## Sheets

From the bottom on a phone; in a wide window under their button or in the middle.

| Element | What it is | Code |
| --- | --- | --- |
| **Bottom sheet** | The one they are all made of: a handle or a ×, ‹ back, a title. | `mobile/BottomSheet.tsx` |
| **Menu** | The activity, Settings, About, Data, Send feedback… | `mobile/AppMenu.tsx`, rows in `mobile/MenuRows.tsx`, pages in `dialogs/` |
| **Layers, More layers, Legend** | Tiles to tap; what's on the map now, explained. | `mobile/LayersSheet.tsx`, `mobile/Legend.tsx` |
| **Conditions** | The weather and the light on the map, by day and hour. | `mobile/WeatherPanel.tsx` |
| **Filters** | Ranges, grades and switches. | `search/HikeFilters.tsx`, `RideFiltersForm.tsx`, `TrailFiltersForm.tsx`, parts in `search/chips.tsx` |

## Lists

| Element | What it is | Code |
| --- | --- | --- |
| **Hikes** | All, Cantons, Favourites, My Hikes; the chips, the sort. | `mobile/HikesPage.tsx` |
| **List** | Cards or rows, also Plan's suggestions. | `suggest/OutingList.tsx` |
| **Row** | A name, a small map of Switzerland, figures in four columns. | `suggest/OutingRow.tsx` |
| **Card in a list** | That row with a map on top, then a 3D picture. | `suggest/ListedCard.tsx`, `suggest/HikeMap.tsx` |
| **Places found** | In the search. | `search/PlaceResults.tsx` |

## Cards

What's picked on the map or in a list.

| Element | What it is | Code |
| --- | --- | --- |
| **Way card** | The frame of the five below: short, or whole with its details. | `mobile/WayCard.tsx` |
| **Hike**, **Ride**, **Ski trail** | | `mobile/HikeCard.tsx` with `route/RoutePanel.tsx`, `rides/RidePanel.tsx`, `trails/TrailPanel.tsx` |
| **Cross-country centre** | | `centres/CentrePanel.tsx` |
| **One of My Hikes** | Also while it's drawn, with the tools. | `my-hikes/MyHikesPanel.tsx`, `my-hikes/DrawTools.tsx` |
| **Look card** | The frame of the three below: a picture from edge to edge. | `panels/LookCard.tsx` |
| **Webcam**, **Viewpoint**, **Place** | | `panels/WebcamPanel.tsx`, `ViewpointPanel.tsx`, `PlacePanel.tsx` |
| **Closure** | The closures and detours at a point. | `panels/ClosurePanel.tsx` |
| **Elevation profile** | Point at it for the height and the spot on the map. | `sections/ElevationProfile.tsx` |

## Plan

| Element | What it is | Code |
| --- | --- | --- |
| **Plan** | The steps Where, Day, Travel, Go?. | `mobile/PlanPage.tsx` |
| **Days** | Each with a map of the weather, or with the hike's. | `mobile/DayCards.tsx`, `mobile/DayButtons.tsx` |
| **Overview** | The day's weather and light by the hour, as a bar. | `mobile/DayStrip.tsx` |
| **Travel** | The ways there and back, with the companies' logos. | `trip/TripPlanner.tsx`, `trip/RideIcons.tsx` |
| **Go?** | Three sections: **Day plan** (the day by the hour, with the tickets), to share, **Check** (what's fine, what isn't known, what speaks against the day), then **Weather** (hour by hour during the hike). | `mobile/GoWeather.tsx`, `route/DayWarning.tsx`, `route/dayCheck.ts` |

## Full screen

| Element | What it is | Code |
| --- | --- | --- |
| **Webcam, viewpoint** | One frame: the closest ones each way, a small map of Switzerland. | `panels/Carousel.tsx`, `WebcamCarousel.tsx`, `ViewpointCarousel.tsx` |
| **Panorama** | The view from a point, the peaks named. | `panorama/PanoramaPanel.tsx` |
| **Flyover** | Along the route in 3D. | `modes/flyover/Flyover.tsx` |

## Buttons

| Element | What it is | Code |
| --- | --- | --- |
| **Main and second button** | The main one filled in dark red, the others outlined. | `m-main`, `m-second` in `styles/mobile.css` |
| **Handle** | Closes or folds what's opened, on a phone. | `shared/Handle.tsx` |
| **×** | Closes, in a wide window; clears a field. | `shared/CloseIcon.tsx`, `styles/base.css` |

## Colours and text

The names in `index.css`, for the light and the dark look.

| Colour | Light | Dark |
| --- | --- | --- |
| `--bg` | `#f9f9f7` | `#0d0d0d` |
| `--surface` | `#fcfcfb` | `#1a1a19` |
| `--panel` | `rgba(252, 252, 251, 0.96)` | `rgba(26, 26, 25, 0.96)` |
| `--fg` | `#0b0b0b` | `#f0efec` |
| `--fg-2` | `#52514e` | `#c3c2b7` |
| `--muted` | `#898781` | `#898781` |
| `--grid` | `#e1e0d9` | `#2c2c2a` |
| `--axis` | `#c3c2b7` | `#383835` |
| `--border` | `rgba(11, 11, 11, 0.1)` | `rgba(255, 255, 255, 0.1)` |
| `--hover` | `rgba(11, 11, 11, 0.05)` | `rgba(255, 255, 255, 0.06)` |
| `--ok` | `#006300` | `#0ca30c` |
| `--err` | `#d03b3b` | `#e66767` |
| `--accent` | `#e5322d` | `#f0534e` |
| `--main` | `#8a0f14` | `#b92d32` |
| `--main-text` | `#8a0f14` | `#e2696c` |
| `--selected` | `--main-text`, 20 % | the same |
| `--blue` | `#1f6fc9` | `#5aa2e6` |
| `--amber` | `#d9a21b` | `#f2c14e` |
| `--warn` | `#b86e00` | `#f0a81e` |

| Text size | |
| --- | --- |
| `--fs-xs` | 11px |
| `--fs-sm` | 12px |
| `--fs-md` | 13px |
| `--fs-lg` | 15px |
| `--fs-xl` | 19px |

What the map itself draws, its symbols, lines and areas: [cartography.md](cartography.md).
