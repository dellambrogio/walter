# Dialogs

What isn't about the map: Walter itself, the visitor's settings and data, their activities. The code is in
`app/src/ui/dialogs/` (`SettingsDialog.tsx`, `settingsFields.tsx`: the fields Settings and Welcome share;
`AboutDialog.tsx`, `DeveloperDialog.tsx`, `DataDialog.tsx`, `UserData.tsx`: Data's last section, `FeedbackDialog.tsx`, `WelcomeDialog.tsx`, `ActivitiesDialog.tsx`, `IconGallery.tsx`).

## The dialogs

| Dialog | Opened from | What's in it |
| --- | --- | --- |
| **Welcome** | by itself, on a first visit (not on a link to a stage or a hike) | two steps, under a drawn landscape that slides along with them (still with reduced motion): what Walter is and the start station (a search, or **Locate me**, which lists the stations nearby to pick from; Settings has both too), and with public transport or without, then the hiking day (the usual day, the lunch break); dots say which step; Skip and × at both, Next, then Back and Done |
| **Settings** | ☰ Walter → Settings | Transportation (the start station; Getting there: Public transport, at first, or No public transport, which starts every plan as the hike alone and hides Leaving at), Hiking day (leaving at, the usual day: None, at first, or a weekday, a line under it saying what the calendar starts on, tomorrow or the next such day; the lunch break), Calendar (where "Add to calendar" puts the day), Interface theme (System preference, at first, Dark or White: the interface's look, never the map's), and Save at the end |
| **About** | ☰ Walter → About | the animated logo (its + turns), in one of its colours at random, the next every 7 seconds; who made Walter, the source code, Walter's WhatsApp channel, thanks for the inspiration (a list of names, each with a link to their work where there is one); at the end the app's version (when it was built, its commit) |
| **Data** | ☰ Walter → Data | three sections, one open at a time (opening one closes the other), the first at first: **Last updated** (how fresh each kind of data is: live, the forecast's run, or the day it was last taken from its source; the data's version, its Release, "local bundle" on a developer's machine), **Providers and credits** (each provider with its credit, in a box that scrolls, but not on a phone on its side; the link to their details and licences), **User data** (what stays in the browser, what is sent to whom; Export…, Import… My Hikes; Stored data: Show; Reset) |
| **Send feedback** | ☰ Walter → Send feedback | the feedback form, Tally's, in a frame loaded only once the dialog is open; under it, where the answers go and Open in a new tab. Offline: that it needs a connection. It gets Walter's version and the activity (a custom one just as "custom"), never the page's address |
| **Developer** | ☰ Walter → Developer | for who works on Walter: the pages of its elements (`#ui`, `#cartography`) and the source code on GitHub, three cards in a row, each under a small picture of what it opens (the dock, a piece of map, lines of code) with a line on what's there, opening in a new tab; on a phone one per line, the picture on the left; at the end the version and its commit |
| **Activities** | the [activity switch](activity.md) → Edit activities… | the built-in activities and the visitor's own: copy, rename, icon (the gallery, under it), folders and what they hold ([activity.md](activity.md)) |

## Rules

- **Modal, over everything**: a backdrop over the map and the panels, the dialog centred, scrolling inside with its
  header (name and ×) kept on top. Not a mode: closed, back to the mode it opened over ([mode.md](mode.md)).
- **Closed with ×, Escape or a click on the backdrop.** Welcome alone ignores the backdrop (a stray tap on the map
  would lose it for good); its × is Skip. Escape in the icon gallery closes the gallery, not the dialog.
- **Saved as picked**: each field keeps its choice at once, and the app follows it; no Cancel. Settings' **Save**, at its
  end, and Welcome's Done only close, for who looks for one; closing with × keeps the choices too.
- **Kept in this browser only**, and the dialogs say so; Welcome says it can be changed later in ☰ → Settings, with
  the same fields.
- **Asks first only what can't be undone**: Reset (everything Walter keeps here gone, then it opens again from its
  plain address).
- A dialog is for what isn't on the map. Something about a hike, a place or a point goes in a [panel](panel.md).
