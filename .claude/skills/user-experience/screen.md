# The screen

The frame is `mobile/MobileShell.tsx` (`styles/mobile.css`; the wide window's in `styles/wide.css`).

## On a phone (up to 720 px)

| Where | What |
| --- | --- |
| Top left | **Walter**, the logo, which is the menu, and the search's lens (on Explore and Weather) or box (in Hikes) |
| Top right, on Explore and Weather | **3D**, **Layers** (in Weather the weather's own), in this order; before them **N ↑** (North up), only while the map is turned |
| Bottom | the tabs **Explore**, **Weather**, **Hikes** (named after the activity: Rides, Ski trails) and **Plan** |
| Above the tabs, in Weather | the day and the hour, always |
| Over the bottom, above those | a card or a sheet; a notification just above it |

- **Controls are only at the top and at the bottom**, never at the sides. No + and −: two fingers zoom.
- Plan has only the logo at the top, its title at the right of it, on one line.
- **Explore** tapped again on the map closes what's open there, the one on top first. So does **Weather**, but for a hike, which has no card there and stays selected.

## In a wide window (from 721 px)

- **A column on the left** (the logo and the search box, the tabs Weather, Hikes and Plan, in the phone's order) and **the map beside it**, always in view: no Explore tab.
- **What's opened slides in from the bottom, under the list**, which stays: the open one is marked in it and kept in sight, and another one clicked takes its place. **The bar between them is dragged** (or moved with the arrow keys) to
  give either more room, never so much that the other is lost; this browser keeps it (`mobile/SplitBar.tsx`). Over a plan a card has the whole column.
- Layers and Legend under their button (in Weather none: its layers are in the column, the day and the hour at the bottom of the map); the menu under the logo.
- **+** and **−** at the bottom right. A × in place of a phone's handle.
- Going from one to the other keeps what's open.

`useWide()` (`shared/useWide.ts`) says which one it is; it's the same test as the styles'.

## Sheets

- What's opened from a button is a **sheet from the bottom** (`mobile/BottomSheet.tsx`): the menu, Layers, the filters. As tall as what's in it, then it scrolls.
- **Its pages are inside it**: More layers, Legend, Settings open in its place, with **‹** back to the one before.
- The map under a sheet is dimmed.

## Buttons

- **One main button** in a card or a step, filled in dark red (`m-main`); the others outlined (`m-second`), in an even grid, each with an icon and words.
- **On** (a tab, a chip, a tile, a map button) is one look everywhere: a darker background (`--selected`), no check mark and no strong outline. A base map picked has a ring round its picture.
- **At least 44 px** to tap (`styles/touch.css`).
- Icons are lucide's, or the sign the map draws.

## Notifications

- **All of one kind, in one place** (`notification/`): on a phone just above the tabs or what's open over them, in a wide window at the bottom of the map; one at a time, with a ×.
- `notify()` says what **just happened** (a link copied, what a layer shows) and goes by itself. `useNotice()` says what **holds for now** (what narrows the hikes, the season's offer) and stays until it no longer does.
- What's part of a page (loading, a card that can't be loaded) stays in the page.

## The menu

- The activity, Settings, Send feedback, News on WhatsApp, About, Data, Developer (`mobile/AppMenu.tsx`): rows that say what's set now ("Lunch break · 45 min") and open a page.
- A choice is a list with a tick on the one picked, and applies at once.
- **The activity** (Hiking, Winter hiking, Cycling, Cross-country skiing: `activities/activities.ts`) says what the list, the map and Layers offer. It's asked once, on the first visit; when the season turns, a
  notification offers the other hiking, once. Changing it closes the route open, but not a hike being drawn. Each keeps its own layers in this browser.

## A phone's own ways

- The map runs under the notch and the home bar; the controls stay clear of them.
- The keyboard's Search key puts the keyboard away; a field is 16 px so iOS doesn't zoom in.
- Share is the share sheet; SBB and SchweizMobil links open their apps; a GPX goes to the share sheet.
- The screen stays on while a hike, a ride or a trail is open.
