# Loading, empty and error states

What the screen says while it waits, when there's nothing, and when something can't be reached.

## The start

- **A splash** (`web/index.html`, `shared/splash.ts`) until the map's first view is whole: a skyline over the logo turns red with each step reached. After 6 s the map shows as it is.

## Loading

- **In place, small**: "Loading…", "Asking the timetable…", a spinner in the corner of a card's map. Never over the whole screen.
- **The last answer stays** while a new one is asked, rather than blinking empty.
- **What's a bonus loads last and only if seen**: the cards' 3D pictures.
- Every download goes through `track()` with a name a hiker understands (`shared/loading.ts`; `askJson` does it). Nothing shows them for now.

## Empty

- **Says why, and what to do**: "No hikes match. Try another word or fewer filters.", "No favourites yet. Open one and tap Add to favourites…", "Pick what the map shows".
- **A forecast that doesn't cover the day** says until when it goes, where it would be.

## Errors

- **What the visitor can't do without says so**, plainly, with **Try again** where that helps: the hikes, a card, the timetable, a webcam's picture.
- **What's extra just isn't there**: a place's photos, a hike's text, the 3D picture (the flat map stays). No error, no empty frame.
- **An error is never taken for "none"**: a service too busy to answer isn't "no photos", and Check says "not checked", never fine.
- **The app itself failing** shows "Something went wrong" (`shared/CrashScreen.tsx`): Reload, or Start from the map.
- **Storage blocked** (private browsing): the choice just isn't remembered; nothing breaks.

## Rules

- **Never a dead end**: an empty or failed state names the next step where there is one.
- **Stay in place**: loading, empty and error take the place of what they stand for, so nothing jumps when it comes.
