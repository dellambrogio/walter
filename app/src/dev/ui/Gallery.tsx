// Every kind of element of the interface on one page, live: the app's own components with sample data, so it can't
// show anything but what the app has. Opened with #ui (main.tsx), linked from ☰ → Developer. Listed in
// doc/user-interface.md too: a new element goes in both.

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import '../../ui/App.css'
import './gallery.css'
import { fetchWeather } from '../../data_providers/meteoswiss/api'
import type { Weather } from '../../data_providers/meteoswiss/types'
import { fetchStage, type StageDetail } from '../../data_providers/swissmobility/api'
import type { CalendarApp, Origin } from '../../storage/store'
import { BUILT_IN } from '../../ui/activities/activities'
import type { GalleryIcon } from '../../ui/activities/gallery'
import { AboutDialog } from '../../ui/dialogs/AboutDialog'
import { ActivitiesDialog } from '../../ui/dialogs/ActivitiesDialog'
import { DataDialog } from '../../ui/dialogs/DataDialog'
import { DeveloperDialog } from '../../ui/dialogs/DeveloperDialog'
import { FeedbackDialog } from '../../ui/dialogs/FeedbackDialog'
import { IconGallery } from '../../ui/dialogs/IconGallery'
import { SettingsDialog } from '../../ui/dialogs/SettingsDialog'
import { CalendarField } from '../../ui/dialogs/settingsFields'
import { LayerRow } from '../../ui/dock/LayersDrawer'
import { OVERLAY_TILES } from '../../ui/dock/tiles'
import { MapButtons } from '../../ui/map/MapControls'
import { PresetChip } from '../../ui/search/PresetChip'
import { useHikePresets } from '../../ui/search/presets'
import { hikeParts } from '../../ui/search/filterText'
import { Chip, GradeField, RangeField } from '../../ui/search/chips'
import { DEFAULT_FILTERS, type Filters } from '../../ui/search/filters'
import { ElevationProfile } from '../../ui/sections/ElevationProfile'
import { Section } from '../../ui/sections/Section'
import { WeatherSection } from '../../ui/sections/WeatherSection'
import { Standing } from './Standing'

const STAGE = '1.11' // Via Alpina, Grindelwald – Lauterbrunnen
const none = () => {}
const DIALOGS = ['Settings', 'About', 'Data', 'Send feedback', 'Developer', 'Activities'] as const
const COLOURS = ['bg', 'surface', 'panel', 'fg', 'fg-2', 'muted', 'border', 'hover', 'accent', 'main', 'main-text', 'blue', 'amber', 'warn', 'ok', 'err']
const SIZES = ['fs-xs', 'fs-sm', 'fs-md', 'fs-lg', 'fs-xl']
const GROUPS = ['Onboarding', 'Around the map', 'Search and filters', 'Drawers', 'Panels', 'In a panel', 'Mode bars', 'Dialogs', 'Controls', 'Colours and text']
const slug = (name: string) => `ui-${name.toLowerCase().replaceAll(' ', '-')}`

type Text = { name: string; about: string; code: string } // its name, what it is, where its code is (under app/src/ui/)
const Head = ({ name, about, code }: Text) => <><h3>{name}</h3><p>{about}</p><code>{code}</code></>

/** An element that stands against the window: alone in a window of its own (Standing), a computer's and a phone's. Over
 *  500 px high, else a computer's is taken for a phone on its side */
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
  return <div className="ui-item" style={{ width: w }}><Head {...text} /><div className="ui-box">{children}</div></div>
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
  const [weather, setWeather] = useState<Weather | null>(null)
  useEffect(() => {
    fetchStage(STAGE).then(setStage, none) // without them the profile and the forecast aren't shown
    fetchWeather().then(setWeather, none)
    document.title = 'Walter: user interface'
  }, [])
  const [day, setDay] = useState('')
  const [origin, setOrigin] = useState<Origin | null>(null)
  const [dialog, setDialog] = useState<(typeof DIALOGS)[number] | null>(null)
  const [terrain, setTerrain] = useState(true)
  const [webcams, setWebcams] = useState(true)
  const [chip, setChip] = useState(true)
  const [range, setRange] = useState<[number, number]>([5, 20])
  const [grades, setGrades] = useState<Filters['fitness']>(DEFAULT_FILTERS.fitness)
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const presets = useHikePresets(filters, hikeParts(filters).length, setFilters)
  const [calendar, setCalendar] = useState<CalendarApp>('google')
  const [icon, setIcon] = useState<GalleryIcon>('mountain:green')
  const close = () => setDialog(null)
  const stageWeather = weather?.stages[STAGE]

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
            What’s picked in Settings and Welcome is kept in this browser, as in the app.
          </p>

          <Group name="Onboarding" about="The start: the splash at each visit, and Welcome on the first.">
            <Framed id="splash" name="Splash" about="Until the map is ready: the skyline turns red with each step of the start. Here it starts again and again, in the next of the logo’s colours." code="shared/splash.ts" h={320} />
            <Framed id="welcome" name="Welcome, 1: the start station" about="What Walter is, and where you leave from. Skipped at any time; a click beside it doesn’t close it." code="dialogs/WelcomeDialog.tsx" h={560} />
            <Framed id="welcome-day" name="Welcome, 2: the hiking day" about="The usual day and the lunch break; the landscape slides along from the first step." code="dialogs/WelcomeDialog.tsx" h={560} />
          </Group>

          <Group name="Around the map" about="What’s always there, over the map.">
            <Framed id="dock" name="Dock" about="The activity, the hiking day, Time, Weather and Layers. A dot marks what’s on; each icon opens its popover." code="dock/LayerDock.tsx" h={520} />
            <Item name="Navigation buttons" about="My location, 3D terrain, north up, and on a desktop zoom: on the right edge." code="map/MapControls.tsx" w={260}><MapButtons terrain={terrain} onTerrain={setTerrain} map={null} onNorth={none} onZoom={none} onHere={none} /></Item>
            <Framed id="loading" name="Loading indicator" about="A line running under the dock while something is on its way; a click says what." code="dock/LoadingIndicator.tsx" h={180} />
          </Group>

          <Group name="Search and filters" about="Finding a hike or a place.">
            <Framed id="search" name="Search bar, filters and results" about="☰ Walter, the search box, the lens that shows the results; then the filters and the list." code="search/FilterPanel.tsx" h={600} />
            <Item name="Filter chip" about="The preset on, or how many filters are set. A click opens the presets, × clears them." code="search/PresetChip.tsx" w={300}><PresetChip controls={presets} onAll={none} /></Item>
            <Item name="Range" about="In the Filters drawer." code="search/chips.tsx" w={300}>
              <div className="filter-fields"><RangeField label="Length" bounds={{ min: 0, max: 40, step: 1 }} value={range} onChange={([lo, hi]) => setRange([lo, hi])} format={(v) => `${v} km`} /></div>
            </Item>
            <Item name="Grades" about="Nothing picked is any." code="search/chips.tsx" w={300}><div className="filter-fields"><GradeField label="Fitness" value={grades} onChange={setGrades} /></div></Item>
          </Group>

          <Group name="Drawers" about="On the right edge, opened and changed by their tabs.">
            <Framed id="drawers" name="Layers, Legend and My Hikes" about="Every layer, in sections, with a search; what the layers that are on mean; the visitor’s own hikes." code="map/MapDrawers.tsx" h={600} />
            <Framed id="filters" name="Filters" about="The presets in a pull-down menu, Save as preset once a filter is changed, every filter, and how many match. Opened by the filter chip: no tab." code="search/FiltersDrawer.tsx, search/HikeFilters.tsx" h={600} />
          </Group>

          <Group name="Panels" about="About one thing picked on the map: at the top right on a computer, a sheet on a phone. Fold, full screen (a webcam, a viewpoint) and close are in one pill, dark red when pointed at.">
            <Framed id="stage" name="Stage" about="A hike, with its mini dock below." code="route/RoutePanel.tsx" h={760} />
            <Framed id="place" name="Place" about="A hut, fountain, viewpoint…" code="panels/PlacePanel.tsx" h={520} />
            <Framed id="webcam" name="Webcam" about="Its latest picture (here a plain colour)." code="panels/WebcamPanel.tsx" h={520} />
            <Framed id="webcam-full" name="Webcam, full screen" about="Over the whole window: the closest webcams each way, a minimap, and Go there, back to the map." code="panels/WebcamCarousel.tsx, panels/Carousel.tsx" h={600} />
            <Framed id="viewpoint-full" name="Viewpoint, full screen" about="In the same frame, the panorama, with ‹ › to turn (here a plain colour)." code="panels/ViewpointCarousel.tsx, panels/Carousel.tsx" h={600} />
            <Framed id="closure" name="Closure" about="The closures and detours at a point." code="panels/ClosurePanel.tsx" h={520} />
          </Group>

          <Group name="In a panel" about="The parts panels are made of.">
            <Item name="Section" about="A heading that folds what’s under it." code="sections/Section.tsx" w={340}><div className="panel"><Section title="Section"><p>What the section holds.</p></Section></div></Item>
            {stage && (
              <Item name="Elevation profile" about="Point at it for the height." code="sections/ElevationProfile.tsx" w={360}>
                <ElevationProfile stepM={stage.profile.step_m} elevations={stage.profile.elevations} color="#1a6b35" />
              </Item>
            )}
            {weather && stageWeather && (
              <Item name="Weather" about="The hiking day's, pulling down the next days; a day picked opens its hours." code="sections/WeatherSection.tsx" w={380}>
                <div className="panel"><WeatherSection weather={stageWeather} dates={weather.dates} highlight={day} onDay={setDay} time={null} /></div>
              </Item>
            )}
          </Group>

          <Group name="Mode bars" about="What can be done with what’s open. A panel’s own, the mini dock, is under the panels above.">
            <Framed id="edit" name="Edit" about="While a hike is drawn." code="modes/EditBar.tsx" h={240} />
          </Group>

          <Group name="Dialogs" about="In the middle, over everything. Closed with ×, Escape or a click beside it.">
            {DIALOGS.map((d) => <button key={d} type="button" onClick={() => setDialog(d)}>{d}</button>)}
          </Group>

          <Group name="Controls" about="The small parts, the same everywhere.">
            <Item name="Layer switch" about="A layer’s icon, name and switch." code="dock/LayersDrawer.tsx" w={280}><LayerRow label="Webcams" on={webcams} onClick={() => setWebcams(!webcams)}>{OVERLAY_TILES.webcams.icon}</LayerRow></Item>
            <Item name="Segmented control" about="One choice of a few." code="dialogs/settingsFields.tsx" w={320}><CalendarField id="ui-calendar" value={calendar} onChange={setCalendar} /></Item>
            <Item name="Chip" about="On or off." code="search/chips.tsx" w={150}><div className="chips"><Chip pressed={chip} onClick={() => setChip(!chip)}>Easy</Chip></div></Item>
            <Item name="Buttons" about="The main action filled, the other outlined." code="styles/base.css" w={280}><div className="ui-row"><button type="button" className="primary">Main</button><button type="button">Other</button></div></Item>
            <Item name="Clear ×" about="Inside the content: clears a field, removes a row." code="styles/base.css" w={200}><button type="button" className="disc inner ui-clear" aria-label="Clear">×</button></Item>
            <Item name="Icon gallery" about="In Activities: an icon and its colour." code="dialogs/IconGallery.tsx" w={380}><IconGallery value={icon} label="the example" onPick={setIcon} onClose={none} /></Item>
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
      {dialog === 'Settings' && <SettingsDialog origin={origin} onOrigin={setOrigin} onWeekday={none} onClose={close} />}
      {dialog === 'About' && <AboutDialog onClose={close} />}
      {dialog === 'Data' && <DataDialog onMyHikesChanged={none} onClose={close} />}
      {dialog === 'Send feedback' && <FeedbackDialog activity={BUILT_IN[0]} onClose={close} />}
      {dialog === 'Developer' && <DeveloperDialog onClose={close} />}
      {dialog === 'Activities' && <ActivitiesDialog activities={BUILT_IN} current={BUILT_IN[0]} onChange={none} onClose={close} />}
    </div>
  )
}
