---
name: user-experience
description: "Walter's user-experience rules (web/, the site since 1.0): the journey Explore → Hikes → Plan, the tab Weather, the screen on a phone and in a wide window, the list, search and filters, the map's clicks, the cards, the plan's four steps, Layers and Legend, the menu, notifications, full screen views (webcam, viewpoint, flyover), My Hikes, and the rules across them (closing, links, loading and empty states, wording and accessibility). Use before adding or changing a card, a sheet, a button or a flow, deciding what a tap on the map does, or where a control belongs, and when asked how something in the app should behave."
---

# User experience

Walter's rules for what the screen offers and how it behaves, one file per topic. Read the files the task touches:

| File | Topic |
| --- | --- |
| [screen.md](screen.md) | the frame: the four tabs, what stands where, a phone and a wide window, sheets, buttons, notifications, the menu |
| [finding.md](finding.md) | Hikes: the list as cards or rows, search, filters, cantons, favourites, the sort |
| [map.md](map.md) | the map: what a tap opens, how what's picked shows, signs, the cantons' bubbles, drawing |
| [layers.md](layers.md) | Layers, More layers, Legend, and the tab Weather |
| [card.md](card.md) | the cards: a hike, a ride, a ski trail, a centre, a webcam, a viewpoint, a place, a closure |
| [plan.md](plan.md) | Plan: Where → Day → Travel → Check, Back and Next, the suggestions |
| [full-screen.md](full-screen.md) | what covers the window: a webcam, a viewpoint, the Panorama, the Flyover |
| [my-hikes.md](my-hikes.md) | My Hikes: the list, a hike, drawing, sharing, GPX |

Across all of them:

| File | Topic |
| --- | --- |
| [closing.md](closing.md) | the handle, ×, Escape, Back: what closes what; what asks first |
| [links.md](links.md) | links and sharing: what a link keeps, old links, Share |
| [states.md](states.md) | loading, empty and error states |
| [wording.md](wording.md) | wording and accessibility |

The code is in `web/src/ui/`; paths in these files are under it unless they say otherwise. A feature can be switched off in
`shared/features.ts`: check its flag before relying on one. `app/`, the interface before 1.0, is only kept for reference: its rules are
in git, before these.

## The rules above the others

- **Phone first.** It has to work with a thumb at 320 px; a wide window is the same, with the map beside it.
- **One journey for everything: Explore → list → Plan**, the same for hikes, rides and ski trails, with the same parts.
- **Explore and the list are for finding** a hike, by what it is: canton, length, views, distance. **Plan is for the day**: weather,
  trains, snow, closures. **Weather is for where to go by the weather and the light.** A control about the day doesn't go in the first two; what's closed today is on the card too.
- **Simple first, more behind one tap**: the common layers, then More layers; a card, then Details.
- **One of each kind**: one card frame, one list, one sheet, one notification, one look for "on". A new element takes the part there is.
- **Never narrowed or hidden without saying so.**
