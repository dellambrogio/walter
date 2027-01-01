# Links out of Walter

The addresses on other sites and apps that Walter sends people to, a file per service. What the app itself asks for data is in
`data_providers/`; a page whose address comes with the data (a hike's on SchweizMobil, a lift's, hut's or webcam's own site) needs nothing here.
Credits (`ui/dialogs/DataDialog.tsx`, `AboutDialog.tsx`), the feedback form and Walter's own channels stay where they're shown.

| File | To |
| --- | --- |
| `sbb.ts` | a connection on sbb.ch or in the SBB Mobile app, for its ticket; a lift's timetable |
| `calendar.ts` | the planned day in Google Calendar or Outlook, or as an .ics file |
| `meteoswiss.ts` | a place's forecast; a webcam's page |
| `swissmobility.ts` | a cycling, mountain bike or skating route on SchweizMobil |
| `openstreetmap.ts` | a spot on the map |
| `mobility.ts` | a car sharing station, to book |
| `slf.ts` | the avalanche bulletin; this season's accidents |
| `myswitzerland.ts` | the cross-country snow report |

Each only makes an address, without asking anything: a new one gets a test with an address tried by hand.

## MeteoSwiss's site and app

`meteoswiss.ts` makes the address of a forecast point's page on www.meteoswiss.admin.ch: `local-forecasts/<name>/<postcode>.html`, a mountain's
without a postcode. Checked in January 2027 against the site's sitemap: all 4071 postcode points but 7 and 617 of the 631 mountain points have
one; the weather stations mostly don't (the nearest place's then). The page needs the right name: a postcode alone is a 404.

There's no known deep link into the MeteoSwiss app (`ch.admin.meteoswiss`) for a place. On iOS its universal links
(`/.well-known/apple-app-site-association`) are only the hazards page and the blog. On Android `assetlinks.json` allows the whole site, but which
pages the app takes is in the app, not checked.
