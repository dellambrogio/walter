# The iPhone app

The site in a web view (iOS 17 and later, iPhone and iPad), with its files and the hikes' data in the app, as the Android
app: what a deploy changes is downloaded in the background and used from the next start, more than 20 MB on Wi-Fi only.
The forecasts, the background map and the timetable come from the internet.

| Where | What |
|---|---|
| `Site/` | the files on the phone and their updates; the pack and the list are the Android app's (`android/site_files_for_app.py`) |
| `App/` | the app: the web view, what it asks for, links, downloads |
| `Tests/` | `Site/`'s tests, also on Linux: `just test-ios` |
| `build/` | made by `just ios`, not in git: the packed files and the version |

The page's address in the app is `walter://heywalter.ch/`, as iOS doesn't let an app answer https itself. So a link to
share goes through `siteLink` (`web/src/ui/shared/deeplink.ts`), and what the page asks of another site needs that site to
allow any origin (`Access-Control-Allow-Origin: *`; all of today's do).

## On an iPhone

Needs a Mac with Xcode 26, and an Apple account: a free one signs the app for 7 days, a paid developer account for a
year, and for TestFlight and the App Store.

1. `ios/local.xcconfig` with `DEVELOPMENT_TEAM = <team id>`.
2. `just ios`, choose the iPhone, Run.

In a simulator, without an Apple account: `just ios-sim` (or `just ios-sim "iPhone 18 Pro"`) builds the app and starts it.

Without a Mac, the iPhone app workflow (`.github/workflows/ios.yml`; by hand, `gh workflow run ios.yml`) builds it on GitHub and starts it in a simulator, with
a screenshot. It isn't signed: not for an iPhone.

## To check on a real iPhone

Location; Share, and that the link opens the site; a GPX file; a trip into Apple's calendar; the SBB and SchweizMobil apps
opening from their links; the Flyover and its film; airplane mode, then a hike; an hour in the background after a deploy.
