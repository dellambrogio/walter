---
name: user-experience
description: 'Walter''s user-experience rules: its modes (Navigation, Search, Detail, Edit, Preview, Panorama), what each is for and what it allows, and its UI elements (the activity switch, the dock, the legend, search and filters, the navigation buttons, the panels, the panorama, the dialogs, the Layers drawer, the mode bar, the map''s clicks and hovers, the day there, photos, My Hikes), and the rules across them (closing, the phone, links, loading and empty states, wording and accessibility), what each holds and how it behaves. Use before adding or changing a panel, a bar, a button or a flow, deciding what a click on the map does, or where a control belongs, and when asked how something in the app should behave.'
---

# User experience

Walter's rules for what the screen offers and how it behaves, one file per topic. Read the files the task touches:

| File | Topic |
| --- | --- |
| [mode.md](mode.md) | the modes: what each is for, what it allows, how it ends; what isn't a mode |
| [activity.md](activity.md) | the activity switch, the dock's first icon: what an activity is and what changing it does |
| [dock.md](dock.md) | the dock, centred at the bottom: its icons and their popovers |
| [legend.md](legend.md) | the Legend drawer, on the right: what it shows and when |
| [search.md](search.md) | the search bar, the filter chip and its presets, the Filters drawer and the results: what they find and keep |
| [navigation.md](navigation.md) | the map buttons on a desktop, Map view (the dock's last icon) elsewhere: 3D, North up, zoom |
| [panel.md](panel.md) | the panels: a stage's details, a trail, My Hikes, a centre, a webcam, a place, a closure |
| [panorama.md](panorama.md) | the Panorama: picking the point, the view, the marker on the map |
| [dialog.md](dialog.md) | the dialogs: Welcome, Settings, About, Data, Send feedback, Developer, Activities |
| [layers.md](layers.md) | the Layers drawer, on the right: its sections and switches |
| [mode-bar.md](mode-bar.md) | the mode bar, under the panel or above the dock: the mini dock, Edit's tools, the Flyover |
| [map.md](map.md) | the map: what a click and a hover do, how what's picked shows, drawing |
| [trip.md](trip.md) | the day there: connections there and back, lunch, the plan, Add to calendar |
| [photos.md](photos.md) | photos: their icons on the map, the viewer, the credits |
| [my-hikes.md](my-hikes.md) | My Hikes: the list, a hike, drawing, sharing, GPX |

Across all of them:

| File | Topic |
| --- | --- |
| [closing.md](closing.md) | Escape, ×, Back: what closes what, in which order; what asks first |
| [phone.md](phone.md) | on a phone: the bottom row, the sheets, what steps aside, touch |
| [links.md](links.md) | links and sharing: what a link keeps, old links, Share |
| [states.md](states.md) | loading, empty and error states; the loading indicator |
| [wording.md](wording.md) | wording and accessibility: words, names, roles, keyboard, reduced motion |

A feature can be switched off in `app/src/ui/shared/features.ts`: check its flag before relying on one.

All the elements, live, are on one page of the app: `#ui` (`app/src/dev/ui/`, listed in
`doc/user-interface.md`). A new kind of element goes there too.

Always read [mode.md](mode.md) too: every element's rules hold in the modes it allows. For a new element, also
read the files across all of them.

## Where things are on the screen

| Where | What |
| --- | --- |
| Top left | The [search bar](search.md): ☰ Walter (About, Data, Send feedback, News on WhatsApp, Developer, Settings: `dock/AppMenu.tsx`), the search box, the lens; the [filter chip](search.md) beside it |
| Left | The [results](search.md), sliding in from the left |
| Bottom centre | The [dock](dock.md), from the [activity switch](activity.md) to Layers, or off a desktop the [Map view](navigation.md); on a phone the [mode bar](mode-bar.md) just above it |
| Bottom right | On a desktop the [map buttons](navigation.md) (3D, North up, zoom), always; elsewhere nothing |
| Right | The drawers, [Layers](layers.md), [Legend](legend.md) and [My Hikes](my-hikes.md) (`map/MapDrawers.tsx`): closed, only their tabs on the edge; and [Filters](search.md), opened by the filter chip |
| Top right | A [panel](panel.md) (a hike, a webcam, a place, the [Panorama](panorama.md)…), its mini dock or Edit's bar just below it: a sheet on a phone |
| Centred, over everything | A [dialog](dialog.md) (Welcome, Settings, About, Data, Send feedback, Developer, Activities) |

On a phone (up to 720 px wide) the dock takes the whole width at the bottom.
