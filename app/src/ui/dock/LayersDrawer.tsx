// The Layers drawer's inside (in MapDrawers, beside the Legend): the activity's folders as sections, each layer a row
// with its icon, its name and a switch. The base map's section: the base maps (a choice of one: each a row with a
// switch too, switching one on switches the other off), Relief, Shadow, the canton borders and 3D buildings. Last, in
// every activity, what moves on the map (AnimationSection).

import type { ReactNode } from 'react'
import { BASE_MAPS, CANTONS, CANTONS_PREVIEW, RELIEF, RELIEF_PREVIEW } from '../../basemap/basemaps'
import type { Level } from '../../data_providers/swissmobility/api'
import type { LayerChoice } from '../../layers/overlays'
import type { Activity } from '../activities/activities'
import { FEATURES } from '../shared/features'
import { AnimationSection } from './AnimationSection'
import { BuildingsIcon, ShadowIcon } from './icons'
import { BUILDINGS_ID } from '../../layers/buildings'
import { isLevel, layerSections, onCount, type LayerSection } from './layerSections'
import { itemTile } from './tiles'
import type { Unavailable } from './forecastDays'

type Props = {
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

export function LayersDrawer({ activity, value, onChange, levels, onLevels, shadow, onShadow, unavailable }: Props) {
  const sections = layerSections(activity, { myHikes: FEATURES.myHikes })
  const relief = value.overlays.includes(RELIEF)
  const base = (s: LayerSection) => (
    <>
      <div className="layer-bases" role="radiogroup" aria-label={s.label}>
        {BASE_MAPS.map((b) => (
          <LayerRow key={b.id} label={b.label} on={value.base === b.id} radio onClick={() => onChange({ ...value, base: b.id })}>
            <span className={`tile ${b.id}`} style={{ backgroundImage: `url(${b.preview})` }} />
          </LayerRow>
        ))}
      </div>
      {s.relief && (
        <LayerRow label="Relief" on={relief} onClick={() => onChange({ ...value, overlays: toggle(value.overlays, RELIEF) })}>
          <span className="tile" style={{ backgroundImage: `url(${RELIEF_PREVIEW})` }} />
        </LayerRow>
      )}
      {/* Shadow: the light of the hour picked under Time (12:00 when none is); off, the plain map */}
      <LayerRow label="Shadow" on={shadow} onClick={() => onShadow(!shadow)}>
        <ShadowIcon />
      </LayerRow>
      {/* The canton borders: in every activity, like Shadow */}
      <LayerRow label="Canton borders" on={value.overlays.includes(CANTONS)} onClick={() => onChange({ ...value, overlays: toggle(value.overlays, CANTONS) })}>
        <span className="tile cantons" style={{ backgroundImage: `url(${CANTONS_PREVIEW})` }} />
      </LayerRow>
      {/* The base map's buildings in 3D, from zoom 14: in every activity too */}
      <LayerRow label="3D buildings" on={value.overlays.includes(BUILDINGS_ID)} onClick={() => onChange({ ...value, overlays: toggle(value.overlays, BUILDINGS_ID) })}>
        <BuildingsIcon />
      </LayerRow>
    </>
  )
  return (
    <div className="layers-body">
      {sections.map((s) => {
        const n = onCount(s, levels, value.overlays.filter((o) => !(o in unavailable)))
        return (
          <section key={s.id} className="layer-section" aria-label={s.label}>
            <h3>
              {s.label}
              {n > 0 && <span className="layer-count"> · {n}</span>}
            </h3>
            {s.base
              ? base(s)
              : s.rows.map((c) => {
                  const tile = itemTile(c)
                  const on = isLevel(c) ? levels.includes(c) : value.overlays.includes(c)
                  const flip = () => (isLevel(c) ? onLevels(toggle(levels, c)) : onChange({ ...value, overlays: toggle(value.overlays, c) }))
                  return (
                    <LayerRow key={c} label={tile.label} on={on} onClick={flip} line={isLevel(c)} unavailable={unavailable[c]}>
                      {tile.icon}
                    </LayerRow>
                  )
                })}
          </section>
        )
      })}
      <AnimationSection activity={activity} />
    </div>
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
