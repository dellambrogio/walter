// The Layers drawer's inside (in MapDrawers, beside the Legend): the activity's folders as sections, each layer a row
// with its icon, its name and a switch. The base map's section: the base maps (a choice of one: each a row with a
// switch too, switching one on switches the other off; the activity's three, the others under More maps), Shadow, the canton borders and 3D buildings. Last, in
// every activity, what moves on the map (AnimationSection). On top, a search over all their text (layerSearch.ts): only the
// layers it finds stay, each with what it shows under its name.

import { useRef, useState, type ReactNode } from 'react'
import { CANTONS, CANTONS_PREVIEW, orderedBaseMaps } from '../../basemap/basemaps'
import type { Level } from '../../data_providers/swissmobility/api'
import type { LayerChoice } from '../../layers/overlays'
import type { Activity, Capability } from '../activities/activities'
import { FEATURES } from '../shared/features'
import { AnimationSection } from './AnimationSection'
import { BuildingsIcon, ShadowIcon } from './icons'
import { BUILDINGS_ID } from '../../layers/buildings'
import { isLevel, layerSections, onCount, type LayerSection } from './layerSections'
import { BASE_TEXT, basesFound, BUILDINGS_TEXT, CANTONS_TEXT, found, LAYER_TEXT, searching, SHADOW_TEXT, type LayerText } from './layerSearch'
import { itemTile } from './tiles'
import type { Unavailable } from './forecastDays'

type Props = {
  open: boolean // the drawer is open: opened again, its search starts empty
  activity: Activity
  value: LayerChoice
  onChange: (value: LayerChoice) => void
  levels: Level[] // SchweizMobil hike levels drawn
  onLevels: (levels: Level[]) => void
  shadow: boolean
  onShadow: (on: boolean) => void
  unavailable: Unavailable // the layers with no forecast for the hiking day, greyed out
}

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

export function LayersDrawer({ open, activity, value, onChange, levels, onLevels, shadow, onShadow, unavailable }: Props) {
  const sections = layerSections(activity, { myHikes: FEATURES.myHikes })
  const [query, setQuery] = useState('')
  const [moreMaps, setMoreMaps] = useState(false) // the base maps after the activity's three shown too
  const list = useRef<HTMLDivElement>(null)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setQuery('')
      setMoreMaps(false)
    }
  }
  const search = searching(query)
  const hit = (s: LayerSection, label: string, text: LayerText) => found(query, s.label, label, text.about, text.words)
  // While searching, what the layer shows, under its name: why it was found
  const about = (text: LayerText) => (search ? text.about : undefined)
  const textOf = (c: Capability) => LAYER_TEXT[c as keyof typeof LAYER_TEXT]
  const rowsOf = (s: LayerSection) => s.rows.filter((c) => hit(s, itemTile(c).label, textOf(c)))
  const bases = orderedBaseMaps(activity.baseMap)
  const baseRows = (s: LayerSection) => ({
    // Folded, the one that's on stays; a search looks through them all
    maps: basesFound(query, s.label, [...bases.main, ...bases.more.filter((b) => search || moreMaps || b.id === value.base)]),
    shadow: hit(s, 'Shadow', SHADOW_TEXT),
    cantons: hit(s, 'Canton borders', CANTONS_TEXT),
    buildings: hit(s, '3D buildings', BUILDINGS_TEXT),
  })
  const shown = sections.filter((s) => {
    if (!s.base) return rowsOf(s).length > 0
    const { maps, ...others } = baseRows(s)
    return maps.length > 0 || Object.values(others).some(Boolean)
  })
  const base = (s: LayerSection, rows = baseRows(s)) => (
    <>
      {rows.maps.length > 0 && <div className="layer-bases" role="radiogroup" aria-label={s.label}>
        {rows.maps.map((b) => (
          <LayerRow key={b.id} label={b.label} note={about(BASE_TEXT[b.id])} on={value.base === b.id} radio onClick={() => onChange({ ...value, base: b.id })}>
            <span className={`tile ${b.id}`} style={{ backgroundImage: `url(${b.preview})` }} />
          </LayerRow>
        ))}
      </div>}
      {!search && (
        <button type="button" className="layer-more" aria-expanded={moreMaps} onClick={() => setMoreMaps(!moreMaps)}>
          {moreMaps ? 'Fewer maps' : 'More maps'}
        </button>
      )}
      {/* Shadow: the light of the hour picked under Time (12:00 when none is); off, the plain map */}
      {rows.shadow && <LayerRow label="Shadow" note={about(SHADOW_TEXT)} on={shadow} onClick={() => onShadow(!shadow)}>
        <ShadowIcon />
      </LayerRow>}
      {/* The canton borders: in every activity, like Shadow */}
      {rows.cantons && <LayerRow label="Canton borders" note={about(CANTONS_TEXT)} on={value.overlays.includes(CANTONS)} onClick={() => onChange({ ...value, overlays: toggle(value.overlays, CANTONS) })}>
        <span className="tile cantons" style={{ backgroundImage: `url(${CANTONS_PREVIEW})` }} />
      </LayerRow>}
      {/* The base map's buildings in 3D, from zoom 14: in every activity too */}
      {rows.buildings && <LayerRow label="3D buildings" note={about(BUILDINGS_TEXT)} on={value.overlays.includes(BUILDINGS_ID)} onClick={() => onChange({ ...value, overlays: toggle(value.overlays, BUILDINGS_ID) })}>
        <BuildingsIcon />
      </LayerRow>}
    </>
  )
  return (
    <>
      {/* Stays put under the drawer's header; the layers scroll */}
      <div className="layers-search">
        <input className="search" type="search" placeholder="Search layers, e.g. rain" aria-label="Search layers" enterKeyHint="search"
          value={query} onChange={(e) => { setQuery(e.target.value); list.current?.scrollTo(0, 0) }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </div>
      <div ref={list} className="drawer-scroll">
        {shown.map((s) => {
          const n = onCount({ ...s, rows: rowsOf(s) }, levels, value.overlays.filter((o) => !(o in unavailable)))
          return (
            <section key={s.id} className="layer-section" aria-label={s.label}>
              <h3>
                {s.label}
                {n > 0 && <span className="layer-count"> · {n}</span>}
              </h3>
              {s.base
                ? base(s)
                : rowsOf(s).map((c) => {
                    const tile = itemTile(c)
                    const on = isLevel(c) ? levels.includes(c) : value.overlays.includes(c)
                    const flip = () => (isLevel(c) ? onLevels(toggle(levels, c)) : onChange({ ...value, overlays: toggle(value.overlays, c) }))
                    return (
                      <LayerRow key={c} label={tile.label} on={on} onClick={flip} line={isLevel(c)} note={about(textOf(c))} unavailable={unavailable[c]}>
                        {tile.icon}
                      </LayerRow>
                    )
                  })}
            </section>
          )
        })}
        <AnimationSection activity={activity} query={query} />
        {/* Last, and shown by the CSS only when nothing is above it: Animation knows its own rows */}
        <p className="layers-none" role="status">{search && `No layers match in ${activity.name}. Try another word, or another activity.`}</p>
      </div>
    </>
  )
}

/** One layer: its icon, its name and a switch, the whole row clickable; `radio`, one of a choice (a base map);
 *  `unavailable`, why it can't show now: greyed out, its switch kept as it was for when it can again; `note`, a line under its name */
export function LayerRow({ label, on, onClick, line, radio, unavailable, note, children }: { label: string; on: boolean; onClick: () => void; line?: boolean; radio?: boolean; unavailable?: string; note?: string; children: ReactNode }) {
  return (
    <button type="button" role={radio ? 'radio' : 'switch'} aria-checked={on} className="layer-row" disabled={!!unavailable} onClick={onClick}>
      <span className={`layer-row-icon${line ? ' line' : ''}`} aria-hidden="true">{children}</span>
      <span className="layer-row-name">
        {label}
        {(unavailable ?? note) && <span className="layer-row-note">{unavailable ?? note}</span>}
      </span>
      <span className="layer-switch" aria-hidden="true" />
    </button>
  )
}
