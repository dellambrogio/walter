// The frame round the map: a row at the top (search, layers), four tabs at the bottom,
// Map, Weather (the map with the weather on it), Hikes and Plan, and between them a page or a hike's card. Nothing at the sides. In a wide window the same in a column on the left, with
// the map beside it: three tabs, Weather, Hikes and Plan, and what's opened over them (styles/wide.css). App has the state; here is only which tab and sheet is open.

import { Layers as LayersIcon, Search, X } from 'lucide-react'
import type * as maplibregl from 'maplibre-gl'
import { useEffect, useEffectEvent, useMemo, useState, useSyncExternalStore, type ComponentProps, type ReactNode, useRef } from 'react'
import { flushSync } from 'react-dom'
import type { Place } from '../../data_providers/geoadmin/api'
import type { RideKind } from '../../data_providers/openstreetmap/api'
import { rideOf } from '../rides/rideText'
import type { Level, StageSummary } from '../../data_providers/swissmobility/api'
import type { TripTrack } from '../../data_providers/opentransportdata/api'
import type { BBox } from '../../data_providers/swisstopo/api'
import type { Weather } from '../../data_providers/meteoswiss/api'
import type { LayerChoice } from '../../layers/overlays'
import type { Activity } from '../activities/activities'
import { AppMenu } from './AppMenu'
import { MyLocationButton, useMyLocation } from '../map/MyLocation'
import type { DaySnow } from '../route/dayCheck'
import { CANTONS } from '../search/cantons'
import type { PresetControls } from '../search/presets'
import { useNotice } from '../notification/notifications'
import { todayIso } from '../shared/dates'
import { FEATURES } from '../shared/features'
import { useWide } from '../shared/useWide'
import { ZoomButtons } from './ZoomButtons'
import { suggestWords, type Outing } from '../suggest/outing'
import { SuggestCards, type SuggestCardsProps } from '../suggest/SuggestCards'
import { useOutings } from '../suggest/useOutings'
import { ActivityChoice } from './ActivityChoice'
import { BottomSheet } from './BottomSheet'
import { CantonBubbles } from './CantonBubbles'
import { CountryDays, useCountryWeather } from './CountryWeather'
import { cantonBox, cantonCounts } from './cantonAreas'
import { HikeCard } from './HikeCard'
import { HikesPage, type HikesPageProps, type HikesView, type PlacedMyHike } from './HikesPage'
import { LayersSheet } from './LayersSheet'
import { conditionsOf, loadChoice, saveChoice, weatherDays, type MapWeather, type MapWeatherChoice } from './mapWeather'
import { PlanPage } from './PlanPage'
import { SelectedBar } from './SelectedBar'
import { SplitBar } from './SplitBar'
import { WeatherPanel, WeatherSheet } from './WeatherPanel'
import { WeatherTime } from './WeatherTime'
import { chosen, loadTurnedDown, onTurnedDown, saveTurnedDown, seasonOffer } from './season'
import { hikeWay, type PlannedWay } from '../../selection/plannedWay'
import type { PlanStep } from '../../selection/useSelectedHike'
import type { SelectedTravel } from '../../selection/useSelectedTravel'
import type { SelectedHike } from '../../selection/useSelection'

type Tab = 'map' | 'hikes' | 'plan' | 'weather'
const NEW_HIKE = 'hike:null' // openId of a hike being drawn, not saved yet
/** Closer than this, the map shows the hikes themselves, no longer how many each canton has */
const OVERVIEW_ZOOM = 8.7
/** How far up the weather's day and hour and the tabs go, px */
const WEATHER_TIME_TOP = 200

type Suggestions = Omit<SuggestCardsProps, 'hikes' | 'favourites' | 'all' | 'selected' | 'onSelected' | 'onSelect' | 'onHover' | 'suggests'>
type Card = Omit<ComponentProps<typeof HikeCard>, 'onPlan' | 'day'>

type Props = {
  hidden: boolean // drawing a hike or the Flyover has the whole screen
  welcome: boolean // the first visit's dialog is open: no notification over its buttons
  map: maplibregl.Map | null
  zoom: number
  menu: Pick<ComponentProps<typeof AppMenu>, 'open' | 'onOpen' | 'onPage'>
  onSettings: () => void
  activity: Activity
  activities: Activity[]
  levels: Level[] // the hikes' drawn
  onActivity: (activity: Activity) => void
  layers: LayerChoice
  onLayers: (layers: LayerChoice) => void
  mapWeather: { value: MapWeatherChoice | null; onChange: (value: MapWeatherChoice | null) => void; shown: MapWeather } // null: off, in the other tabs
  suggests: SuggestCardsProps['suggests'] | null // what the activity has to find; null: nothing
  suggestions: Suggestions
  text: string
  onText: (text: string) => void
  place: Place | null
  onPlace: (place: Place) => boolean
  stages: StageSummary[] | null
  everywhere: StageSummary[] | null // the hikes matching, in every canton
  results: StageSummary[] | null // those in the canton picked
  foundRides: ReadonlySet<string> | null // the rides the filters and the search keep; null while loading
  failed: boolean
  canton: string
  onCanton: (canton: string) => void
  onFocus: (box: BBox) => void
  presets: PresetControls
  filterFields: ReactNode
  favourites: ReadonlySet<string>
  favouriteRides: ReadonlySet<string>
  myHikes: PlacedMyHike[]
  onMyHike: (id: number) => void
  onNewHike?: () => boolean // draws one; false: what's being drawn is kept. Without it the activity doesn't draw
  onMyHikesChanged: () => void // after an import
  hasMyHikes: boolean // the activity has them
  done: ReadonlySet<string>
  doneRides: ReadonlySet<string>
  onSelect: (picked: Outing, back: boolean) => boolean // back: a hike, from its end to its start; false: what's being drawn is kept
  onWay: (way: PlannedWay, fly: boolean) => void // what's planned, on the map again
  openKey: string | null // what's open, as a plan's key
  openWay: PlannedWay | null | undefined // the hike, ride or ski trail open, to plan; null: it can't be (a route of several days, not reachable), undefined: not loaded yet
  lineCard: ((onPlan: (way: PlannedWay) => void) => ReactNode) | null // a ride's, a ski trail's or one of My Hikes' card
  onCardShown: (shown: boolean) => void // whether the open one's card can be seen: closed then, it's deselected
  onHover: (id: string | null) => void // the hike the mouse is on, in the list or a card
  mapPicks: number // one more each time something is picked on the map
  openId: string | null // the hike (one of My Hikes: "hike:5"), trail or ride open
  panelOpen: boolean // that, or another panel over the map
  onClosePanel: () => void
  card: Card | null // the hike's
  planned: SelectedHike
  travel: SelectedTravel
  day: string
  onDay: (day: string) => void
  weather: Weather | null
  daySnow: DaySnow | 'none' | null
  originName: string | null
  onTrack: (track: TripTrack | null) => void
}

export function MobileShell(p: Props) {
  const { map, activity, suggests, canton, presets, place, text, card, openId, layers } = p
  const wide = useWide()
  // In a wide window, where the map is always there, 'map' is what's opened: over the list, which shows without it
  const [tab, setTab] = useState<Tab>('map')
  const [view, setView] = useState<HikesView>('all')
  const [sheet, setSheet] = useState<'layers' | 'weather' | 'filters' | 'activity' | null>(null)
  // A hike opened from a list: closed, back to that list
  const [opened, setOpened] = useState<{ id: string; from: Tab } | null>(null)
  // Picked in the list or in Plan: to its Plan as soon as it's loaded, what it was picked in staying meanwhile
  const [toPlan, setToPlan] = useState(false)
  const [lastOpen, setLastOpen] = useState(openId)
  if (openId !== lastOpen) {
    setLastOpen(openId)
    if (!openId) setToPlan(false)
    if (opened && opened.id !== openId) {
      // Also from the Plan it went straight to, on a phone with Back
      if (lastOpen === opened.id && !openId && (tab === 'map' || (!wide && tab === 'plan' && opened.from === 'hikes' && p.planned.way))) setTab(opened.from)
      // A new hike, saved: closed, back to the list too
      if (lastOpen === opened.id) setOpened(lastOpen === NEW_HIKE && openId?.startsWith('hike:') ? { ...opened, id: openId } : null)
    }
    if (wide && openId && tab === 'hikes' && !toPlan) setTab('map') // with the browser's Back
  }
  const [weatherOver, setWeatherOver] = useState(false) // in a wide window, the weather's layers over what was open when its tab was picked
  // Picked on the map beside the plan or the list: it's shown over them; closed, back to the plan
  const [picks, setPicks] = useState(p.mapPicks)
  const [overPlan, setOverPlan] = useState(false)
  if (picks !== p.mapPicks) {
    setPicks(p.mapPicks)
    setToPlan(false)
    setWeatherOver(false)
    if (wide && tab !== 'weather') { // there it's shown over the weather
      if (tab !== 'map') setOverPlan(tab === 'plan')
      setTab('map')
      setSheet(null)
    }
  }
  const [wasOpen, setWasOpen] = useState(p.panelOpen)
  if (p.panelOpen !== wasOpen) {
    setWeatherOver(false)
    setWasOpen(p.panelOpen)
    if (!p.panelOpen && overPlan) {
      setOverPlan(false)
      if (wide && tab === 'map') setTab('plan')
    }
  }
  const turnedDown = useSyncExternalStore(onTurnedDown, loadTurnedDown)
  const [today] = useState(() => new Date())
  const offer = seasonOffer(activity, today, turnedDown)
  const location = useMyLocation(map, () => setTab((now) => (now === 'weather' ? now : 'map')))
  const bearing = useTurned(map)

  // On the map and in Plan the search is a lens, until it's tapped; in Hikes always the whole box
  const [searchOn, setSearchOn] = useState<Tab | null>(null)
  const searching = wide || tab === 'hikes' || searchOn === tab
  const searchBox = useRef<HTMLInputElement>(null)
  const openSearch = () => {
    flushSync(() => setSearchOn(tab)) // an iPhone brings up the keyboard only within the tap
    searchBox.current?.focus()
  }
  const myLocation = FEATURES.myLocation && 'geolocation' in navigator && <MyLocationButton {...location} />

  const isHikes = suggests === 'hikes'
  // Each kind of activity's Plan has only its own
  const planned = { ...p.planned, way: suggests && p.planned.where !== suggests ? null : p.planned.way }
  const words = suggestWords(suggests ?? 'hikes', p.suggestions.trailKinds)
  const counts = useMemo(() => cantonCounts(p.everywhere ?? []), [p.everywhere])
  const name = words.many[0].toUpperCase() + words.many.slice(1)
  // The other sports' short names fit a tab; both kinds of winter trails don't
  const tabName = name.length > 12 ? 'Trails' : name

  const open = (s: Outing, from: Tab, back = false) => {
    putKeyboardAway()
    p.onHover(null)
    if (!p.onSelect(s, back)) return
    setOverPlan(false)
    setOpened({ id: s.id, from })
    setToPlan(true)
  }
  const toCanton = (id: string) => {
    p.onCanton(id)
    const box = id && cantonBox(id)
    if (box) p.onFocus(box)
  }
  const { onCanton, onFocus } = p
  const pickBubble = useMemo(() => (id: string) => {
    onCanton(id)
    const box = cantonBox(id)
    if (box) onFocus(box)
    setView('all')
    setTab('map') // beside the plan: to the list, which says it's narrowed
  }, [onCanton, onFocus])
  const clear = () => {
    presets.clear()
    p.onCanton('')
    p.onText('')
  }
  const toPlace = (to: Place) => {
    putKeyboardAway()
    if (p.onPlace(to)) setTab('map')
  }

  const narrowed = isHikes && (!!canton || presets.count > 0 || !!text)
  const country = isHikes && !canton && !text && !place && !p.panelOpen && p.zoom < OVERVIEW_ZOOM && !p.hidden
  const overview = country && tab !== 'weather' && (wide || tab === 'map') // the bubbles would hide the weather
  const isPlanned = !!planned.way && planned.way.key === p.openKey
  const { mapWeather } = p
  /** The whole country on the map: moved up, if it's low, to be above the day and hour */
  const showCountry = () => {
    if (!map) return
    const [top, bottom] = [map.project([8.2, 47.8]).y, map.project([8.2, 45.8]).y]
    const by = bottom - (window.innerHeight - WEATHER_TIME_TOP)
    if (by > 0 && top - by > 40) map.panBy([0, by])
  }
  const plan = (way: PlannedWay) => {
    if (!isPlanned) planned.select(way, suggests ?? 'hikes') // selected with its card already, but a shared hike that isn't saved
    setTab('plan')
  }
  /** The button of its card, or of its bar in Weather */
  const goOn = (way: PlannedWay) => {
    plan(way)
    planned.goOn()
  }
  const drop = () => {
    planned.deselect()
    if (isPlanned) p.onClosePanel() // it was on the map for the plan
  }
  const { onWay, openWay, onCardShown } = p
  const planPicked = useEffectEvent((way: PlannedWay | null) => {
    setToPlan(false)
    if (!way) return setTab('map') // its card says why, or has its stages
    plan(way)
  })
  useEffect(() => {
    if (toPlan && openWay !== undefined) planPicked(openWay)
  }, [toPlan, openWay])
  // What's planned on the map, a hike the way round it's planned; in a wide window it's beside the plan as long as nothing else is open
  const besidePlan = wide && tab === 'plan' && !p.hidden && !p.panelOpen ? planned.way : null
  useEffect(() => {
    if (besidePlan) onWay(besidePlan, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- App's onWay is a new one each time
  }, [besidePlan])
  // The weather is on the map only in its own tab, each time as it was left
  const inWeather = tab === 'weather'
  // It's for a day: without one there are all of them at a glance, until one is picked or the tab is left
  const needsDay = inWeather && !p.day
  // There a hike, ride or ski trail stays selected on the map, without its card: that's in the other tabs, here there's a bar (SelectedBar.tsx). A webcam or a place has its own
  const noCard = inWeather && !!openId && !p.hidden
  const panelShown = p.panelOpen && !noCard
  useEffect(() => {
    mapWeather.onChange(inWeather ? loadChoice(p.day) : null)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on entering and leaving the tab
  }, [inWeather])
  const weatherOn = inWeather ? mapWeather.value : null
  const weather = weatherOn && { kinds: conditionsOf(activity), value: weatherOn, shown: mapWeather.shown, base: layers.base, onChange: (next: MapWeatherChoice) => { saveChoice(next); mapWeather.onChange(next) } }
  // A wide window's column has its layers, or what's opened; a phone has them in a sheet
  const layersShown = wide && (!panelShown || weatherOver)
  const selected = inWeather && p.day && planned.way && <SelectedBar key={planned.way.key} way={planned.way} day={p.day} weather={p.weather} onPlan={() => planned.way && goOn(planned.way)} onDrop={drop} wide={wide} />
  const toTab = (to: Tab) => {
    setToPlan(false)
    if (to === 'weather' && !p.day) setSheet(null) // the days are in its place
    if (to === 'weather' && needsDay) return // the tabs are in use under it
    if (to === 'weather' && inWeather) { // Weather again: what's open goes, the one on top first
      if (wide && panelShown && weatherOver) return setWeatherOver(false)
      if (!panelShown) return
      setOpened(null)
      p.onClosePanel()
      return
    }
    if (to === 'weather') {
      setWeatherOver(wide && p.panelOpen && !openId)
      if (!wide && country) showCountry()
    }
    if (!wide && to === 'map' && tab === 'map') { // Map again: what's open over it goes, the one on top first
      setOpened(null) // it stays on the map, not back to the list
      if (p.panelOpen) p.onClosePanel()
      return
    }
    setOverPlan(false)
    // The one open is where to go: as soon as it's loaded
    if (to === 'plan' && openId && planned.way?.id !== openId) {
      if (openWay) return plan(openWay)
      if (openWay === undefined) return setToPlan(true)
    }
    if (wide && to === 'plan' && planned.way && !isPlanned) onWay(planned.way, true)
    setTab(to)
  }
  const strip = [
    canton && CANTONS[canton],
    narrowed && p.results && `${p.results.length.toLocaleString('de-CH')} ${p.results.length === 1 ? words.one : words.many}`,
    !narrowed && place && `Near ${place.name}`,
    presets.presets.find((x) => x.id === presets.current)?.name ?? (presets.count > 0 && 'Filtered'),
    text && `“${text}”`,
  ].filter(Boolean).join(' · ')
  // A wide window's list says itself what narrows it
  const free = !p.hidden && !p.welcome && (wide || ((tab === 'map' || inWeather) && !panelShown))
  useNotice('shell', !free ? null
    : strip && !wide ? { text: strip, action: { label: 'See list', run: () => { setView('all'); setTab('hikes') } }, close: { label: 'Clear search and filters', run: clear } }
    : offer ? {
        text: `${offer.id === 'winter-hiking' ? 'It’s winter' : 'The snow is going'}: see the ${offer.name.toLowerCase()}?`,
        action: { label: 'Switch', run: () => p.onActivity(offer) }, close: { label: 'No thanks', run: () => saveTurnedDown(offer.id) },
      } : null)

  // A wide window: what's opened is under the list, in the same column; one picked beside the plan has the whole of it, over the plan
  const split = wide && !p.hidden && p.panelOpen && tab !== 'plan' && !inWeather && !overPlan && !toPlan
  const cardShown = (tab === 'map' || split) && !toPlan && !noCard
  useEffect(() => onCardShown(cardShown), [onCardShown, cardShown])
  const list: Omit<HikesPageProps, 'results' | 'saved' | 'hiked'> = {
    words, hikes: isHikes, view, onView: setView, text, place, onPlace: toPlace, counts, failed: p.failed, canton,
    onCanton: (id) => {
      toCanton(id)
      setView('all')
    },
    done: p.done, presets, onFilters: () => setSheet('filters'), onClear: clear, originName: p.originName,
    onSelect: (s) => open(s, 'hikes'), onHover: p.onHover, covered: wide && (tab === 'plan' || inWeather || (p.panelOpen && !split && !toPlan)), open: split ? p.openId : null, planned: planned.way?.id ?? null,
    mine: p.hasMyHikes ? {
      hikes: p.myHikes,
      onOpen: (id) => {
        setOpened({ id: `hike:${id}`, from: 'hikes' })
        setTab('map')
        p.onMyHike(id)
      },
      onNew: p.onNewHike && (() => {
        if (!p.onNewHike?.()) return
        setOpened({ id: NEW_HIKE, from: 'hikes' })
        setTab('map')
      }),
      onImported: p.onMyHikesChanged,
      shown: layers.overlays.includes('my-hikes'),
      onShown: (on) => p.onLayers({ ...layers, overlays: [...layers.overlays.filter((o) => o !== 'my-hikes'), ...(on ? ['my-hikes'] : [])] }),
    } : null,
  }

  const menu = <AppMenu {...p.menu} activityName={activity.name} originName={p.originName} onActivity={() => setSheet('activity')} />
  const tools = (
    <div className={`m-tools${wide ? ' m-map-tools' : ''}`} role="group" aria-label="Map">
      {myLocation}
      {bearing && <button type="button" aria-label="Turn the map north up" title="North up" onClick={() => map?.easeTo({ bearing: 0 })}>N ↑</button>}
      <button type="button" aria-label="See it in 3D" title={layers.terrain ? 'Flat map' : '3D mountains'} aria-pressed={layers.terrain} onClick={() => p.onLayers({ ...layers, terrain: !layers.terrain })}>3D</button>
      {/* On a phone Weather has only its own; a wide window has those in the column, and the map's here as in every tab */}
      {wide || !inWeather ? <button type="button" aria-label="Layers" title="Layers" aria-haspopup="dialog" onClick={() => setSheet('layers')}><LayersIcon aria-hidden="true" /></button>
        : <button type="button" aria-label="Weather layers" title="Weather layers" aria-haspopup="dialog" onClick={() => setSheet('weather')}><LayersIcon aria-hidden="true" /></button>}
    </div>
  )
  // The same order everywhere; a wide window has the map always there, so no Explore
  const pages: [Tab, string][] = [['weather', 'Weather'], ['hikes', tabName], ['plan', 'Plan']]
  const tabs: [Tab, string][] = wide ? pages : [['map', 'Explore'], ...pages]
  const nav = (
    <nav className="m-tabs" aria-label="Walter">
      {tabs.map(([id, label]) => (
        <button key={id} type="button" aria-current={(wide && tab === 'map' ? 'hikes' : tab) === id ? 'page' : undefined} onClick={() => toTab(id)}>{label}</button>
      ))}
    </nav>
  )
  return (
    <>
    <div className="m-shell" hidden={p.hidden}>
      {/* On a phone Plan has the logo beside its title, and nothing to search */}
      {(wide || tab !== 'plan') && <header className="m-top">
        <div className={`m-search${searching ? '' : ' short'}`}>
          {menu}
          {searching ? (
            <>
              <Search size={17} aria-hidden="true" />
              <input
                ref={searchBox}
                type="search"
                aria-label={`Search ${words.many} and places`}
                placeholder={`Search ${words.many} and places`}
                enterKeyHint="search"
                autoComplete="off"
                value={text || (place?.name ?? '')}
                onChange={(e) => {
                  p.onText(e.target.value)
                  setView('all')
                  if (e.target.value) setTab('hikes')
                }}
                onKeyDown={(e) => (e.key === 'Enter' || (e.key === 'Escape' && searchOn)) && e.currentTarget.blur()}
                // later: what was tapped is still where it was
                onBlur={() => window.setTimeout(() => setSearchOn(null), 200)}
              />
              {!wide && tab !== 'hikes' && <button type="button" className="m-icon" aria-label="Close the search" onClick={() => setSearchOn(null)}><X size={20} aria-hidden="true" /></button>}
            </>
          ) : (
            <button type="button" className="m-icon" aria-label={`Search ${words.many} and places`} onClick={openSearch}><Search size={20} aria-hidden="true" /></button>
          )}
        </div>
        {/* What changes the map, together */}
        {!wide && (tab === 'map' || inWeather) && !searching && tools}
      </header>}
      {wide && nav}
      {wide && tools}
      {wide && <ZoomButtons map={map} />}
      {weather && layersShown && <WeatherPanel {...weather} selected={selected} over={weatherOver && panelShown} onClose={panelShown ? () => setWeatherOver(false) : null} />}
      {weather && <WeatherTime value={weather.value} selected={p.day} onChange={weather.onChange} onDay={p.onDay} shown={weather.shown} />}
      {!wide && !panelShown && selected}

      {/* in 3D they'd float over the mountains */}
      {map && overview && !layers.terrain && <CantonBubbles map={map} counts={counts} onPick={pickBubble} />}
      {split && <SplitBar />}
      {(tab === 'map' || split) && !toPlan && card && (
        <HikeCard {...card} day={p.day} onPlan={() => card.stage && goOn(hikeWay(card.stage))} />
      )}
      {(wide || tab === 'hikes') && (isHikes || !suggests ? (
        <HikesPage key={activity.id} {...list} results={p.results} saved={p.stages?.filter((s) => p.favourites.has(s.id)) ?? []} hiked={p.stages?.filter((s) => p.done.has(s.id)) ?? []} />
      ) : (
        <SportPage key={activity.id} list={{ ...list, done: p.doneRides }} suggests={suggests} suggestions={p.suggestions} weather={p.weather} found={p.foundRides} saved={p.favouriteRides} />
      ))}
      <PlanPage
        shown={tab === 'plan'} menu={!wide && tab === 'plan' && menu} way={planned.way} step={planned.step} onStep={(step: PlanStep) => planned.setStep(step)}
        onDrop={drop}
        onSwap={() => {
          const swapped = planned.way?.swap?.()
          if (!swapped) return
          // the same hike open on the map turns with it
          if (isPlanned) onWay(swapped, false)
          planned.select(swapped)
        }}
        travel={p.travel} day={p.day} onDay={p.onDay} weather={p.weather} originName={p.originName} onSettings={p.onSettings} daySnow={p.daySnow} onTrack={p.onTrack}
        savedCount={isHikes ? p.favourites.size : suggests === 'rides' ? [...p.favouriteRides].filter((id) => p.suggestions.rideKinds.includes(rideOf(id)?.kind as RideKind)).length : 0}
        onAll={() => { setView('all'); setTab('hikes') }}
        onSaved={() => { setView('saved'); setTab('hikes') }}
        many={words.many}
        good={suggests && <SuggestCards key={suggests} {...p.suggestions} suggests={suggests} hikes={p.results} favourites={isHikes ? p.favourites : p.favouriteRides} all={p.stages} selected={planned.way} onSelected={() => planned.way && goOn(planned.way)} onSelect={(s) => open(s, 'plan')} onHover={p.onHover} />}
      />

      {!wide && nav}

      {sheet === 'layers' && <LayersSheet map={map} routes={{ levels: p.levels, favourites: p.favourites.size > 0, favouriteRides: [...p.favouriteRides].flatMap((id) => rideOf(id)?.kind ?? []), myHikes: p.myHikes.length > 0 }} activity={activity} zoom={p.zoom} value={layers} onChange={p.onLayers} onClose={() => setSheet(null)} />}
      {sheet === 'weather' && weather && !wide && <WeatherSheet {...weather} onClose={() => setSheet(null)} />}
      {needsDay && !sheet && <DaysSheet onPick={p.onDay} onLeave={() => setTab('map')} />}
      {sheet === 'filters' && (
        <BottomSheet title="Filters" at="column" onClose={() => setSheet(null)} extra={presets.count > 0 && <button type="button" className="m-plain" onClick={presets.clear}>Clear</button>}
          foot={<button type="button" className="m-main" onClick={() => setSheet(null)}>{isHikes && p.results ? `Show ${p.results.length.toLocaleString('de-CH')} ${p.results.length === 1 ? words.one : words.many}` : 'Done'}</button>}>
          <div className="m-filters">{p.filterFields}</div>
        </BottomSheet>
      )}
      {sheet === 'activity' && (
        <BottomSheet title="Activity" onClose={() => setSheet(null)}>
          <ActivityChoice activities={p.activities} activity={activity} onPick={(a) => { chosen(); p.onActivity(a); setSheet(null) }} />
        </BottomSheet>
      )}
    </div>
    {!toPlan && !noCard && p.lineCard?.(goOn)}
    </>
  )
}

/** Weather's days at a glance, each a small map of Switzerland; the one picked is then on the map. Nothing else closes it */
function DaysSheet({ onPick, onLeave }: { onPick: (day: string) => void; onLeave: () => void }) {
  const country = useCountryWeather()
  return (
    <BottomSheet title="The next days" at="column" aboveTabs onLeave={onLeave}>
      <CountryDays weather={country} days={weatherDays(todayIso())} day="" onPick={onPick} />
    </BottomSheet>
  )
}

const putKeyboardAway = () => document.activeElement instanceof HTMLInputElement && document.activeElement.blur()

/** The list of an activity without SchweizMobil's hikes: the rides, the ski trails and sledge runs */
function SportPage({ list, suggests, suggestions, weather, found, saved }: { list: Omit<HikesPageProps, 'results' | 'saved' | 'hiked'>; suggests: SuggestCardsProps['suggests']; suggestions: Suggestions; weather: Weather | null; found: ReadonlySet<string> | null; saved: ReadonlySet<string> }) {
  // All of them: the filters and the search are for the list, not for those saved or ridden
  const { outings, ways, failed } = useOutings({ ...suggestions, rideIds: null, suggests, hikes: null, weather })
  const results = suggests === 'rides' && found && outings ? outings.filter((s) => found.has(s.id)) : outings
  return <HikesPage {...list} results={results} failed={failed} ways={ways} saved={outings?.filter((s) => saved.has(s.id)) ?? []} hiked={outings?.filter((s) => list.done.has(s.id)) ?? []} mine={null} />
}

/** Whether the map is turned away from north */
function useTurned(map: maplibregl.Map | null): boolean {
  const [turned, setTurned] = useState(false)
  useEffect(() => {
    if (!map) return
    const follow = () => setTurned(Math.abs(map.getBearing()) > 2)
    follow()
    map.on('rotateend', follow)
    return () => void map.off('rotateend', follow)
  }, [map])
  return turned
}
