# User interface

Every kind of element in Walter's interface. To see them live, the app's own components with sample data, open the app at `#ui`:

- locally (`just dev`): http://localhost:5173/#ui
- on the site, once deployed: https://heywalter.ch/#ui

The page is linked from nowhere in the app, but it isn't protected: whoever has the address can open it.

Its code is in `app/src/dev/ui/`: a new element goes in `Gallery.tsx` (`Standing.tsx` for one that stands against the window, such as a panel) and in the list below.
How each element behaves is in the user-experience rules (`.claude/skills/user-experience/`). The paths are under `app/src/ui/`.

## Onboarding

The start: the splash at each visit, and Welcome on the first.

| Element | What it is | Code |
| --- | --- | --- |
| **Splash** | Until the map is ready: the skyline turns red with each step of the start. | `shared/splash.ts`, `app/index.html` |
| **Welcome** | Two steps: what Walter is and the start station, then the hiking day. Skipped at any time. | `dialogs/WelcomeDialog.tsx` |

## Around the map

What's always there, over the map.

| Element | What it is | Code |
| --- | --- | --- |
| **Dock** | The activity, the hiking day, Time, Weather and Layers. A dot marks what's on; each icon opens its popover. | `dock/LayerDock.tsx` |
| **Navigation buttons** | My location, 3D terrain, north up, and on a desktop zoom: on the right edge. | `map/MapControls.tsx` |
| **Loading indicator** | A line running under the dock while something is on its way; a click says what. | `dock/LoadingIndicator.tsx` |

## Search and filters

Finding a hike or a place.

| Element | What it is | Code |
| --- | --- | --- |
| **Search bar, filters and results** | ☰ Walter, the search box, the lens that shows the results; then the filters and the list. | `search/FilterPanel.tsx` |
| **Filter chip** | The preset on, or how many filters are set. A click opens the presets, × clears them. | `search/PresetChip.tsx` |
| **Range** | In the Filters drawer. | `search/chips.tsx` |
| **Grades** | Nothing picked is any. | `search/chips.tsx` |

## Drawers

On the right edge, opened and changed by their tabs.

| Element | What it is | Code |
| --- | --- | --- |
| **Layers, Legend and My Hikes** | Every layer, in sections, with a search; what the layers that are on mean; the visitor's own hikes. | `map/MapDrawers.tsx` |
| **Filters** | The presets in a pull-down menu, Save as preset once a filter is changed, every filter, and how many match. Opened by the filter chip: no tab. | `search/FiltersDrawer.tsx`, `search/HikeFilters.tsx` |

## Panels

About one thing picked on the map: at the top right on a computer, a sheet on a phone. Fold, full screen (a webcam, a viewpoint) and close are in one pill, dark red when pointed at.

| Element | What it is | Code |
| --- | --- | --- |
| **Stage** | A hike, with its mini dock below. | `route/RoutePanel.tsx` |
| **Place** | A hut, fountain, viewpoint… | `panels/PlacePanel.tsx` |
| **Webcam** | Its latest picture (here a plain colour). | `panels/WebcamPanel.tsx` |
| **Webcam, full screen** | Over the whole window: the closest webcams each way, a minimap, and Go there, back to the map. | `panels/WebcamCarousel.tsx`, `panels/Carousel.tsx` |
| **Viewpoint, full screen** | In the same frame, the panorama, with ‹ › to turn. | `panels/ViewpointCarousel.tsx`, `panels/Carousel.tsx` |
| **Closure** | The closures and detours at a point. | `panels/ClosurePanel.tsx` |

## In a panel

The parts panels are made of.

| Element | What it is | Code |
| --- | --- | --- |
| **Section** | A heading that folds what's under it. | `sections/Section.tsx` |
| **Elevation profile** | Point at it for the height. | `sections/ElevationProfile.tsx` |
| **Weather** | A day clicked opens its hours. | `sections/WeatherSection.tsx` |

## Mode bars

What can be done with what's open. A panel's own, the mini dock, is under the panels above.

| Element | What it is | Code |
| --- | --- | --- |
| **Edit** | While a hike is drawn. | `modes/EditBar.tsx` |
| **Flyover** | Elsewhere, over the whole window: flies along the route in 3D. | `modes/flyover/Flyover.tsx` |

## Dialogs

In the middle, over everything. Closed with ×, Escape or a click beside it.

| Dialog | Code |
| --- | --- |
| **Settings** | `dialogs/SettingsDialog.tsx` |
| **About** | `dialogs/AboutDialog.tsx` |
| **Data** | `dialogs/DataDialog.tsx` |
| **Send feedback** | `dialogs/FeedbackDialog.tsx` |
| **Developer** | `dialogs/DeveloperDialog.tsx` |
| **Activities** | `dialogs/ActivitiesDialog.tsx` |

## Controls

The small parts, the same everywhere.

| Element | What it is | Code |
| --- | --- | --- |
| **Layer switch** | A layer's icon, name and switch. | `dock/LayersDrawer.tsx` |
| **Segmented control** | One choice of a few. | `dialogs/settingsFields.tsx` |
| **Chip** | On or off. | `search/chips.tsx` |
| **Buttons** | The main action filled, the other outlined. | `styles/base.css` |
| **Clear ×** | Inside the content: clears a field, removes a row. | `styles/base.css` |
| **Icon gallery** | In Activities: an icon and its colour. | `dialogs/IconGallery.tsx` |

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

## Not on the page

They need a map or live data; see them in the app: the map itself and its tooltips, a trail, a cross-country centre, one of My Hikes, the Panorama, and a webcam, viewpoint or photo full screen.

What the map itself draws, its symbols, lines and areas, has a page of its own, `#cartography`: [cartography.md](cartography.md).
