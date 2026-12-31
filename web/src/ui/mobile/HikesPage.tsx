// Hikes, the list: all of them, by canton, those saved, or one's own (My Hikes). By what a hike is, not by the day (that's the Plan's)

import { LayoutGrid, List, Pencil } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Place } from '../../data_providers/geoadmin/api'
import { WhereMap, WhereOutline } from './WhereMap'
import type { BBox } from '../../data_providers/swisstopo/types'
import type { MyHikeProperties } from '../../storage/myHikes'
import { MY_HIKES_COLOR } from '../../layers/myHikes'
import { FieldRow } from './MenuRows'
import { useImportHikes } from '../my-hikes/useImportHikes'
import { CANTONS } from '../search/cantons'
import { awayText, kmFrom } from '../search/near'
import { PlaceResults } from '../search/PlaceResults'
import type { PresetControls } from '../search/presets'
import { travelText } from '../search/travel'
import { usePanoramas } from '../search/usePanoramas'
import { usePlaces } from '../search/usePlaces'
import { CheckIcon } from '../shared/CheckIcon'
import { formatHours } from '../shared/format'
import { useWide } from '../shared/useWide'
import { levelLabel, WINTER } from '../shared/levels'
import { rideOf } from '../rides/rideText'
import { outingColor, type Outing } from '../suggest/outing'
import { ListedCard } from '../suggest/OutingCard'
import { fetchWays, type WaysFile } from '../../data_providers/ways'
import { BottomSheet } from './BottomSheet'
import { SORT_NAMES, sortHikes, type HikeSort } from './sortHikes'

const MORE = 30 // hikes added at a time, as each row draws a map
const AHEAD = '800px' // how far before the list's end the next ones are added
const AS_CARDS = 'walter.mobile.cards' // the list as cards, kept in this browser
/** One of My Hikes, and where it is */
export type PlacedMyHike = MyHikeProperties & { bbox: BBox }
export type HikesView = 'all' | 'cantons' | 'saved' | 'mine'

export type HikesPageProps = {
  words: { one: string; many: string } // what the activity has: hikes, rides, ski trails
  hikes: boolean // SchweizMobil's: with cantons and views
  view: HikesView
  onView: (view: HikesView) => void
  text: string
  place: Place | null // picked in the search: the nearest to it first
  onPlace: (place: Place) => void
  results: Outing[] | null // matching the search, the filters and the canton; null while loading
  counts: ReadonlyMap<string, number> // the same by canton, whichever is picked
  failed: boolean
  ways?: WaysFile | null // the rides' and ski trails' rough lines, for the cards' maps; the hikes' are fetched here
  canton: string
  onCanton: (canton: string) => void
  saved: Outing[]
  hiked: Outing[] // marked as done, saved or not
  mine: { hikes: PlacedMyHike[]; onOpen: (id: number) => void; onNew?: () => void; onImported: () => void; shown: boolean; onShown: (on: boolean) => void } | null // My Hikes; null: the activity has none
  done: ReadonlySet<string>
  presets: PresetControls
  onFilters: () => void
  onClear: () => void // the filters, the canton and the search
  originName: string | null
  onSelect: (picked: Outing) => void
  onHover: (id: string | null) => void // the row the mouse is on
  covered?: boolean // a wide window: what's opened from it lies over it, and it's back as it was
}

export function HikesPage(p: HikesPageProps) {
  const wide = useWide()
  const { results, counts, canton, place, presets, originName } = p
  const segments: [HikesView, string][] = [['all', 'All'], ...(p.hikes ? [['cantons', 'Cantons'] as [HikesView, string]] : []), ['saved', 'Favourites'], ...(p.mine ? [['mine', 'My Hikes'] as [HikesView, string]] : [])]
  const view = segments.some(([id]) => id === p.view) ? p.view : 'all' // another activity may not have it
  const [sort, setSort] = useState<HikeSort>(place ? 'near' : p.hikes ? 'views' : originName ? 'near' : 'long')
  const [sorting, setSorting] = useState(false)
  // A place picked in the search: the nearest to it, until another order is chosen
  const [sortedFor, setSortedFor] = useState(place?.id)
  if (place?.id !== sortedFor) {
    setSortedFor(place?.id)
    if (place) setSort('near')
  }
  // Another list starts from its top again
  const listKey = [view, canton, p.text, sort, presets.current, presets.count, place?.id].join('|')
  const [shown, setShown] = useState({ of: listKey, n: MORE })
  const n = shown.of === listKey ? shown.n : MORE
  const page = useRef<HTMLElement>(null)
  const end = useRef<HTMLDivElement>(null) // after the last row, while there are more
  useEffect(() => { page.current?.scrollTo(0, 0) }, [listKey]) // in braces: newer browsers return a promise, no clean-up
  const views = usePanoramas(p.hikes)
  const places = usePlaces(p.text)
  const away = (s: Outing) => (place ? kmFrom(place, s.ends) : s.station_km)
  const sorted = results && view === 'all' ? sortHikes(results, sort, views, away) : []
  const more = sorted.length > n
  // Watched afresh after each addition, so it goes on while the end is still near
  useEffect(() => {
    if (!more || !end.current) return
    const near = new IntersectionObserver(([e]) => e.isIntersecting && setShown({ of: listKey, n: n + MORE }), { root: page.current, rootMargin: `0px 0px ${AHEAD} 0px` })
    near.observe(end.current)
    return () => near.disconnect()
  }, [more, listKey, n])
  const [cards, setCards] = useState(() => {
    try { return localStorage.getItem(AS_CARDS) === '1' } catch { return false }
  })
  const showCards = (on: boolean) => {
    setCards(on)
    page.current?.scrollTo(0, 0)
    try { localStorage.setItem(AS_CARDS, on ? '1' : '0') } catch { /* not kept */ }
  }
  const [stageWays, setStageWays] = useState<WaysFile | null>(null)
  const wantWays = cards && p.hikes
  useEffect(() => {
    if (!wantWays) return
    let live = true
    void fetchWays().then((file) => live && setStageWays(file))
    return () => { live = false }
  }, [wantWays])
  const ways = p.hikes ? stageWays : p.ways
  const sorts = (Object.keys(SORT_NAMES) as HikeSort[]).filter((id) => (id === 'views' ? p.hikes : id !== 'near' || place || originName))
  const nearName = place?.name ?? originName
  const sortName = (id: HikeSort) => `${SORT_NAMES[id]}${id === 'near' && nearName ? ` to ${nearName}` : ''}`
  const filtered = presets.count > 0 || !!canton || !!p.text
  const item = (s: Outing) => (
    <li key={s.id}>
      <button type="button" className="m-hike" onClick={() => p.onSelect(s)} onMouseEnter={() => p.onHover(s.id)} onMouseLeave={() => p.onHover(null)}>
        <span className="swatch" style={{ background: outingColor(s) }} />
        <span>
          <strong>{s.sport || s.from_name === s.to_name ? s.route_name : `${s.from_name} → ${s.to_name}`}{p.done.has(s.id) && <CheckIcon filled size={14} />}</strong>
          <span className="muted">
            {s.sport ? s.what : WINTER.includes(s.level) && `${levelLabel(s.level)} · `}
            {!s.sport && (s.from_name === s.to_name ? `Round trip from ${s.from_name}` : s.route_name)}
            {s.canton && !canton && ` · ${CANTONS[s.canton]}`}
          </span>
          <span>{rideOf(s.id) ? '~' : ''}{formatHours(s.time_h)} · {s.km} km{(!s.sport || s.ascent > 0) && ` · ↑ ${s.ascent.toLocaleString('de-CH')} m`}</span>
          {place ? <span className="muted">{awayText(kmFrom(place, s.ends), place)}</span> : sort === 'near' && s.station_km !== null && <span className="muted">{travelText(s.station_km)}</span>}
        </span>
        <WhereMap bbox={s.bbox} color={outingColor(s)} />
      </button>
    </li>
  )
  const card = (s: Outing) => (
    <ListedCard key={s.id} hike={s} way={ways?.stages[s.id]} done={p.done.has(s.id)} onSelect={p.onSelect} onHover={p.onHover}
      note={place ? awayText(kmFrom(place, s.ends), place) : sort === 'near' && s.station_km !== null ? travelText(s.station_km) : s.canton && !canton ? CANTONS[s.canton] : undefined} />
  )
  const list = (some: Outing[]) => (cards ? <ol className="suggest-cards">{some.map(card)}</ol> : <ol className="m-list">{some.map(item)}</ol>)
  const look = (
    <button type="button" className="m-icon" aria-label={cards ? 'Show as a list' : 'Show as cards'} title={cards ? 'Show as a list' : 'Show as cards'} onClick={() => showCards(!cards)}>
      {cards ? <List size={20} aria-hidden="true" /> : <LayoutGrid size={20} aria-hidden="true" />}
    </button>
  )
  return (
    <section ref={page} className={`m-page m-hikes${p.covered ? ' covered' : ''}`} aria-label={p.words.many}>
      <WhereOutline />
      <div className="m-seg" role="group" aria-label={`Which ${p.words.many}`}>
        {segments.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => p.onView(id)}>{label}</button>
        ))}
      </div>
      {(view === 'all' || view === 'cantons') && (
        <div className="m-chips">
          <button type="button" aria-pressed={presets.count > 0 && !presets.current} onClick={p.onFilters}>Filters{presets.count > 0 && !presets.current ? ` · ${presets.count}` : ''}</button>
          {canton && <button type="button" aria-pressed aria-label={`${CANTONS[canton]}: all of Switzerland again`} onClick={() => p.onCanton('')}>{CANTONS[canton]} ×</button>}
          {presets.presets.map((preset) => <button key={preset.id} type="button" aria-pressed={presets.current === preset.id} onClick={() => presets.pick(preset.id)}>{preset.name}</button>)}
        </div>
      )}
      {view === 'all' && (
        <>
          {p.text && <PlaceResults text={p.text} places={places ?? []} onPick={p.onPlace} />}
          <div className="m-list-head">
            <h2>{results ? `${results.length.toLocaleString('de-CH')} ${results.length === 1 ? p.words.one : p.words.many}${canton ? ` in ${CANTONS[canton]}` : ''}` : p.failed ? `The ${p.words.many} couldn’t be loaded` : `Loading the ${p.words.many}…`}</h2>
            {look}
            {wide ? (
              <select className="m-sort" aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as HikeSort)}>
                {sorts.map((id) => <option key={id} value={id}>{sortName(id)}</option>)}
              </select>
            ) : <button type="button" className="m-plain" aria-haspopup="dialog" onClick={() => setSorting(true)}>{SORT_NAMES[sort]} ▾</button>}
          </div>
          {list(sorted.slice(0, n))}
          {more && <div ref={end} />}
          {results?.length === 0 && (
            <>
              <p className="m-empty">No {p.words.many} match. Try another word or fewer filters.</p>
              {filtered && <button type="button" className="m-second" onClick={p.onClear}>Clear search and filters</button>}
            </>
          )}
        </>
      )}
      {view === 'cantons' && (
        <ul className="m-list">
          {[...counts].sort(([a], [b]) => CANTONS[a].localeCompare(CANTONS[b], 'de')).map(([id, count]) => (
            <li key={id}><button type="button" className="m-row" onClick={() => p.onCanton(id)}><span>{CANTONS[id]}</span><span className="muted">{count}</span></button></li>
          ))}
          {results && !counts.size && <p className="m-empty">No {p.words.many} match. Try another word or fewer filters.</p>}
        </ul>
      )}
      {view === 'saved' && (
        <>
          {p.saved.length + p.hiked.length > 0 && <div className="m-list-head"><h2>{p.saved.length} {p.saved.length === 1 ? 'favourite' : 'favourites'}</h2>{look}</div>}
          {list(p.saved)}
          {!p.saved.length && <p className="m-empty">No favourites yet. Open one and {wide ? 'click' : 'tap'} Add to favourites or its star, and it will be here.</p>}
          {p.hiked.length > 0 && (
            <>
              <h2 className="m-group">{p.hikes ? 'Hiked' : 'Ridden'} <span className="muted">{p.hiked.length}</span></h2>
              {list(p.hiked)}
            </>
          )}
        </>
      )}
      {view === 'mine' && p.mine && <MyHikes {...p.mine} />}
      {sorting && (
        <BottomSheet title="Sort by" onClose={() => setSorting(false)}>
          <div role="radiogroup" aria-label="Sort by">
            {sorts.map((id) => (
              <button key={id} type="button" role="radio" aria-checked={sort === id} className="m-choice" onClick={() => { setSort(id); setSorting(false) }}>
                {sortName(id)}
              </button>
            ))}
          </div>
        </BottomSheet>
      )}
    </section>
  )
}

/** The hikes drawn by the visitor: New hike, those to do, then those done */
function MyHikes({ hikes, onOpen, onNew, onImported, shown, onShown }: NonNullable<HikesPageProps['mine']>) {
  const importing = useImportHikes(onImported)
  const list = (some: PlacedMyHike[]) => (
    <ol className="m-list">
      {some.map((h) => (
        <li key={h.id}>
          <button type="button" className="m-hike" onClick={() => onOpen(h.id)}>
            <span className="swatch" style={{ background: MY_HIKES_COLOR }} />
            <span><strong>{h.name}{h.done && <CheckIcon filled size={14} />}</strong><span>{formatHours(h.time_h)} · {h.km.toFixed(1)} km · ↑ {h.ascent.toLocaleString('de-CH')} m</span></span>
            <WhereMap bbox={h.bbox} color={MY_HIKES_COLOR} />
          </button>
        </li>
      ))}
    </ol>
  )
  const hiked = hikes.filter((h) => h.done)
  return (
    <>
      {!hikes.length && <p className="m-empty">No hikes of your own yet.{onNew && ' Draw one on the map: the line follows the hiking trails.'}</p>}
      {!onNew && <p className="m-empty">To draw a new one, switch to Hiking: the line follows the summer trails.</p>}
      {(onNew || !hikes.length) && <div className="m-mine">
        {onNew && <button type="button" className="m-second" onClick={onNew}><Pencil size={18} aria-hidden="true" />New hike</button>}
        {!hikes.length && <button type="button" className="m-second" title="From a file exported before" onClick={importing.pick}>Import</button>}
      </div>}
      {importing.field}
      {hikes.length > 0 && <ul className="m-menu"><FieldRow name="Show on the map" field={<input type="checkbox" role="switch" checked={shown} onChange={(e) => onShown(e.target.checked)} />} /></ul>}
      {list(hikes.filter((h) => !h.done))}
      {hiked.length > 0 && <><h2 className="m-group">Hiked <span className="muted">{hiked.length}</span></h2>{list(hiked)}</>}
    </>
  )
}
