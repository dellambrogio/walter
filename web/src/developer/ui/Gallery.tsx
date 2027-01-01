// Every kind of element of the interface on one page, live: the app's own components with sample data, so it can't
// show anything but what the app has. Opened with #ui (main.tsx), linked from the menu's Developer. Listed in
// doc/user-interface.md too: a new element goes in both.

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Settings } from 'lucide-react'
import '../../ui/App.css'
import './gallery.css'
import { fetchStage, type StageDetail } from '../../data_providers/swissmobility/api'
import type { Origin } from '../../storage/store'
import { BUILT_IN } from '../../ui/activities/activities'
import { AboutDialog } from '../../ui/dialogs/AboutDialog'
import { DataDialog } from '../../ui/dialogs/DataDialog'
import { DeveloperDialog } from '../../ui/dialogs/DeveloperDialog'
import { FeedbackDialog } from '../../ui/dialogs/FeedbackDialog'
import { SettingsDialog } from '../../ui/dialogs/SettingsDialog'
import { LayerRow } from '../../ui/search/LayerRow'
import { MonthCalendar } from '../../ui/mobile/MonthCalendar'
import { OVERLAY_TILES } from '../../ui/layers/tiles'
import { Choice, FieldRow, Row, Rows } from '../../ui/mobile/MenuRows'
import { Tiles } from '../../ui/mobile/LayersSheet'
import { ZoomButtons } from '../../ui/mobile/ZoomButtons'
import { Chip, GradeField, RangeField } from '../../ui/search/chips'
import { DEFAULT_FILTERS, type Filters } from '../../ui/search/filters'
import { ElevationProfile } from '../../ui/sections/ElevationProfile'
import { todayIso } from '../../ui/shared/dates'
import { levelColor } from '../../ui/shared/levels'
import { STAGE, Standing } from './Standing'

const none = () => {}
const DIALOGS = ['Settings', 'Send feedback', 'About', 'Data', 'Developer'] as const
const COLOURS = ['bg', 'surface', 'panel', 'fg', 'fg-2', 'muted', 'grid', 'axis', 'border', 'hover', 'accent', 'main', 'main-text', 'selected', 'blue', 'amber', 'warn', 'ok', 'err']
const SIZES = ['fs-xs', 'fs-sm', 'fs-md', 'fs-lg', 'fs-xl']
const GROUPS = ['Onboarding', 'The frame', 'Plan', 'Cards', 'Sheets', 'Full screen', 'Controls', 'Colours and text']
const slug = (name: string) => `ui-${name.toLowerCase().replaceAll(' ', '-')}`

type Text = { name: string; about: string; code: string } // its name, what it is, where its code is (under web/src/ui/)
const Head = ({ name, about, code }: Text) => <><h3>{name}</h3><p>{about}</p><code>{code}</code></>

/** An element that stands against the window: alone in a window of its own (Standing), a computer's and a phone's */
function Framed({ id, h, on = 'both', ...text }: Text & { id: string; h: number; on?: 'both' | 'phone' }) {
  const frame = (what: 'desktop' | 'phone') => (
    <iframe className={`ui-frame ${what}`} title={`${text.name}, ${what}`} src={`${import.meta.env.BASE_URL}?ui=${id}`} style={{ height: h }} loading="lazy" />
  )
  return (
    <div className="ui-item">
      <Head {...text} />
      <div className="ui-frames">{on === 'both' && frame('desktop')}{frame('phone')}</div>
    </div>
  )
}

/** An element that goes anywhere: on the page itself */
function Item({ w, children, ...text }: Text & { w: number; children: ReactNode }) {
  return <div className="ui-item" style={{ width: w }}><Head {...text} /><div className="ui-box"><div className="m-shell">{children}</div></div></div>
}

function Group({ name, about, children }: { name: string; about: string; children: ReactNode }) {
  return (
    <section className="ui-group">
      <h2 id={slug(name)}>{name}</h2>
      <p className="ui-lead">{about}</p>
      <div className="ui-items">{children}</div>
    </section>
  )
}

export default function Gallery() {
  const alone = new URLSearchParams(window.location.search).get('ui')
  useEffect(() => {
    if (alone !== 'splash') document.getElementById('splash')?.remove() // index.html's: no map here to fade it out
  }, [alone])
  return alone ? <Standing id={alone} /> : <Page />
}

function Page() {
  const [stage, setStage] = useState<StageDetail | null>(null)
  useEffect(() => {
    fetchStage(STAGE).then(setStage, none) // without it the profile isn't shown
    document.title = 'Walter: user interface'
  }, [])
  const [origin, setOrigin] = useState<Origin | null>(null)
  const [dialog, setDialog] = useState<(typeof DIALOGS)[number] | null>(null)
  const [day, setDay] = useState(todayIso)
  const [webcams, setWebcams] = useState(true)
  const [chip, setChip] = useState(true)
  const [lunch, setLunch] = useState(30)
  const [range, setRange] = useState<[number, number]>([5, 20])
  const [grades, setGrades] = useState<Filters['fitness']>(DEFAULT_FILTERS.fitness)
  const close = () => setDialog(null)

  return (
    <div className="ui-gallery">
      <div className="ui-page">
        <nav className="ui-nav" aria-label="Sections">
          {/* scrolled to, not followed: the hash is the app's own */}
          {GROUPS.map((g) => (
            <a key={g} href={`#${slug(g)}`} onClick={(e) => { e.preventDefault(); document.getElementById(slug(g))?.scrollIntoView() }}>{g}</a>
          ))}
        </nav>
        <main>
          <h1>User interface</h1>
          <p className="ui-lead">
            The app’s own elements, live, in this device’s light or dark look: those that stand against the window as on a computer, then as on a phone.
            The plan, the filters and the favourites are only this page’s; what’s picked in Settings and Welcome is kept in this browser, as in the app.
          </p>

          <Group name="Onboarding" about="The start: the splash at each visit, and Welcome on the first.">
            <Framed id="splash" name="Splash" about="Until the map is ready: the skyline turns red with each step of the start. Here it starts again and again, in the next of the logo’s colours." code="shared/splash.ts" h={320} />
            <Framed id="welcome" name="First visit" about="What you are out to do, then where you leave from. Skipped at any time; a click beside it doesn’t close it." code="mobile/FirstVisit.tsx" h={640} />
          </Group>

          <Group name="The frame" about="Round the map (here a plain colour): a row at the top and the tabs; in a wide window a column on the left.">
            <Framed id="explore" name="Explore" about="On a phone the map alone; in a wide window the list is always beside it." code="mobile/MobileShell.tsx" h={640} />
            <Framed id="weather" name="Weather" about="The weather’s layers, and the day and hour they’re for." code="mobile/WeatherPanel.tsx, mobile/WeatherTime.tsx" h={640} />
            <Framed id="hikes" name="Hikes" about="All, by canton, favourites and My Hikes, as cards or rows. A hike tapped goes to the plan." code="mobile/HikesPage.tsx, suggest/OutingList.tsx" h={640} />
            <Framed id="notification" name="Notification" about="One at a time: what just happened, or what holds for now." code="notification/Notifications.tsx" h={160} />
          </Group>

          <Group name="Plan" about="A day out in four steps, for tomorrow.">
            <Framed id="where" name="Where" about="A few hikes to choose from." code="mobile/PlanPage.tsx, suggest/SuggestCards.tsx" h={640} />
            <Framed id="day" name="Day" about="The forecast’s days, each with its weather at the hike." code="mobile/PlanPage.tsx" h={640} />
            <Framed id="travel" name="Travel" about="The way there, the hike and the way back. The connections are the timetable’s, from the start station in Settings: none without one." code="trip/TripPlanner.tsx, mobile/DayCards.tsx" h={640} />
            <Framed id="go" name="Go?" about="The day by the hour, what speaks for and against it, and the weather." code="trip/TripPlanner.tsx, route/DayWarning.tsx, mobile/GoWeather.tsx" h={640} />
          </Group>

          <Group name="Cards" about="What’s picked on the map or in a list. Short at first on a phone, whole when its handle is pulled up.">
            <Framed id="hike" name="Hike" about="Its figures; whole, its profile and what’s known of it." code="mobile/HikeCard.tsx, mobile/WayCard.tsx" h={640} />
            <Framed id="ride" name="Ride" about="A stage of a cycling, mountain bike or skating route, or the whole." code="rides/RidePanel.tsx" h={640} />
            <Framed id="trail" name="Ski trail" about="Or a sledge run." code="trails/TrailPanel.tsx" h={640} />
            <Framed id="centre" name="Cross-country centre" about="What’s there, and how to get there." code="centres/CentrePanel.tsx" h={640} />
            <Framed id="my-hike" name="One of My Hikes" about="Looked at." code="my-hikes/MyHikesPanel.tsx" h={640} />
            <Framed id="drawing" name="One of My Hikes, drawn" about="The same card with the tools." code="my-hikes/MyHikesPanel.tsx, my-hikes/DrawTools.tsx" h={640} />
            <Framed id="place" name="Place" about="A hut, fountain, restaurant…" code="panels/PlacePanel.tsx" h={520} />
            <Framed id="viewpoint" name="Viewpoint" about="In the app with the panorama from there, which needs the map." code="panels/ViewpointPanel.tsx, panels/LookCard.tsx" h={520} />
            <Framed id="webcam" name="Webcam" about="Its latest picture (here a plain colour)." code="panels/WebcamPanel.tsx, panels/LookCard.tsx" h={520} />
            <Framed id="closure" name="Closure" about="The closures and detours at a point." code="panels/ClosurePanel.tsx" h={520} />
          </Group>

          <Group name="Sheets" about="From the bottom on a phone; in a wide window under their button or in the middle. Closed with the handle or ×, Escape or a click beside it.">
            <Framed id="menu" name="Menu" about="Under Walter’s logo." code="mobile/AppMenu.tsx, mobile/MenuRows.tsx" h={640} />
            <Framed id="layers" name="Layers, More layers and Legend" about="Tiles to tap; a notification says what the one just tapped shows." code="mobile/LayersSheet.tsx, mobile/Legend.tsx" h={640} />
            <div className="ui-item">
              <Head name="The menu’s pages" about="Each opens over this page, as in the app." code="dialogs/, mobile/BottomSheet.tsx" />
              <div className="ui-row">{DIALOGS.map((d) => <button key={d} type="button" onClick={() => setDialog(d)}>{d}</button>)}</div>
            </div>
          </Group>

          <Group name="Full screen" about="Over the whole window: the closest ones each way, a small map of Switzerland, and Go there, back to the map.">
            <Framed id="webcam-full" name="Webcam" about="The arrows go to the closest webcam that way." code="panels/WebcamCarousel.tsx, panels/Carousel.tsx" h={600} />
            <Framed id="viewpoint-full" name="Viewpoint" about="In the same frame, the panorama, with ‹ › to turn (here a plain colour)." code="panels/ViewpointCarousel.tsx, panels/Carousel.tsx" h={600} />
          </Group>

          <Group name="Controls" about="The small parts, the same everywhere.">
            <Item name="Main and second button" about="The main one filled, the other outlined." code="styles/mobile.css" w={320}><div className="m-foot"><button type="button" className="m-second">Back</button><button type="button" className="m-main">Next</button></div></Item>
            <Item name="Zoom" about="In a wide window, for a mouse." code="mobile/ZoomButtons.tsx" w={160}><ZoomButtons map={null} /></Item>
            <Item name="Tiles" about="A layer each, on or off." code="mobile/LayersSheet.tsx" w={320}>
              <Tiles tiles={(['webcams', 'lifts'] as const).map((id) => ({ id, ...OVERLAY_TILES[id], about: '', on: id === 'webcams' ? webcams : !webcams, flip: () => setWebcams(!webcams) }))} />
            </Item>
            <Item name="Rows" about="Where it leads, or what it is." code="mobile/MenuRows.tsx" w={340}><Rows title="Title"><Row Icon={Settings} name="Opens a page" now="as it is now" onClick={none} /><FieldRow name="To read" now="1.0" /></Rows></Item>
            <Item name="Choice" about="One of a few, ticked." code="mobile/MenuRows.tsx" w={300}><Choice label="Lunch" value={lunch} options={[0, 30, 60].map((value) => ({ value, label: value ? `${value} min` : 'No lunch' }))} onPick={setLunch} /></Item>
            <Item name="Calendar" about="A day further ahead than the forecast’s." code="mobile/MonthCalendar.tsx" w={340}><MonthCalendar value={day} onChange={setDay} /></Item>
            <Item name="Range" about="In the filters." code="search/chips.tsx" w={340}>
              <div className="m-filters"><RangeField label="Length" bounds={{ min: 0, max: 40, step: 1 }} value={range} onChange={([lo, hi]) => setRange([lo, hi])} format={(v) => `${v} km`} /></div>
            </Item>
            <Item name="Grades" about="Nothing picked is any." code="search/chips.tsx" w={340}><div className="m-filters"><GradeField label="Fitness" value={grades} onChange={setGrades} /></div></Item>
            <Item name="Switch" about="In the filters: a name and a switch." code="search/LayerRow.tsx" w={300}><div className="m-filters"><LayerRow label="Webcams" on={webcams} onClick={() => setWebcams(!webcams)}>{OVERLAY_TILES.webcams.icon}</LayerRow></div></Item>
            <Item name="Chip" about="On or off." code="search/chips.tsx" w={150}><div className="m-filters"><div className="chips"><Chip pressed={chip} onClick={() => setChip(!chip)}>Easy</Chip></div></div></Item>
            {stage && (
              <Item name="Elevation profile" about="Point at it for the height." code="sections/ElevationProfile.tsx" w={380}>
                <ElevationProfile stepM={stage.profile.step_m} elevations={stage.profile.elevations} color={levelColor(stage.route.level)} />
              </Item>
            )}
          </Group>

          <section className="ui-group">
            <h2 id={slug('Colours and text')}>Colours and text</h2>
            <p className="ui-lead">The names in index.css, in this device’s look.</p>
            <table className="ui-tokens">
              <tbody>
                {COLOURS.map((c) => <tr key={c}><td><span style={{ background: `var(--${c})` } as CSSProperties} /></td><td><code>--{c}</code></td></tr>)}
                {SIZES.map((s) => <tr key={s}><td style={{ fontSize: `var(--${s})` }}>Walter</td><td><code>--{s}</code></td></tr>)}
              </tbody>
            </table>
          </section>
        </main>
      </div>
      {dialog === 'Settings' && <SettingsDialog origin={origin} onOrigin={setOrigin} onClose={close} />}
      {dialog === 'Send feedback' && <FeedbackDialog activity={BUILT_IN[0]} onClose={close} />}
      {dialog === 'About' && <AboutDialog onClose={close} />}
      {dialog === 'Data' && <DataDialog onMyHikesChanged={none} onClose={close} />}
      {dialog === 'Developer' && <DeveloperDialog onClose={close} />}
    </div>
  )
}
