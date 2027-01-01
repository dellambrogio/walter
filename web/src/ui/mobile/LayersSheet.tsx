// The phone's layers: the activity's three base maps, and the few layers that help to find a hike; the others on a page of
// their own, More layers, from where one switched on joins the few. All are tiles to tap. Beside it another page, Legend: what the map's lines, colours and signs
// mean. The weather's layers are in Weather.

import type * as maplibregl from 'maplibre-gl'
import { useEffect, useEffectEvent, useState, type ReactNode } from 'react'
import { BASE_MAPS, CANTONS as CANTON_BORDERS, CANTONS_PREVIEW } from '../../basemap/basemaps'
import { BUILDINGS, BUILDINGS_ID } from '../../layers/buildings'
import { OVERLAYS, type LayerChoice } from '../../layers/overlays'
import { isOn, type Activity } from '../activities/activities'
import { BuildingsIcon, LevelLine } from '../dock/icons'
import { BUILDINGS_TEXT, CANTONS_TEXT, LAYER_TEXT } from '../dock/layerText'
import { itemTile } from '../dock/tiles'
import { notify } from '../notification/notifications'
import { MY_HIKES_COLOR } from '../../layers/myHikes'
import { BottomSheet } from './BottomSheet'
import { Legend } from './Legend'
import { hasColours, type OnMap } from './legendGroups'
import { Row, Rows } from './MenuRows'
import { ALL_BASES, moreLayers, PHONE_LAYERS, phoneBases, type Base, type MoreLayer } from './phoneLayers'

type Props = { map: maplibregl.Map | null; routes: Pick<OnMap, 'levels' | 'favourites' | 'favouriteRides' | 'myHikes'>; activity: Activity; zoom: number; value: LayerChoice; onChange: (value: LayerChoice) => void; onClose: () => void }

export type Tile = { id: string; label: string; about: string; icon: ReactNode; on: boolean; far?: boolean; colours?: boolean; flip: () => void } // far: drawn only from closer; colours: explained in Legend

/** What it shows: a note for a few seconds, so it takes no room in the sheet and nothing moves under the finger */
const tap = (t: Tile) => {
  t.flip()
  notify([t.about, !t.on && t.far && 'Zoom in to see it', !t.on && (t.colours ?? hasColours(t.id)) && 'Colours are in Legend'].filter(Boolean).join(' · '), { title: t.label })
}

export const Tiles = ({ tiles }: { tiles: Tile[] }) => (
  <div className="m-tiles">
    {tiles.map((t) => (
      <button key={t.id} type="button" role="switch" aria-checked={t.on} onClick={() => tap(t)}>
        <span className="layer-row-icon" aria-hidden="true">{t.icon}</span>
        {t.label}
      </button>
    ))}
  </div>
)

const Bases = ({ bases, value, onPick }: { bases: readonly Base[]; value: string; onPick: (base: string) => void }) => (
  <div className="m-tiles m-bases" role="radiogroup" aria-label="Base map">
    {bases.map((b) => (
      <button key={b.id} type="button" role="radio" aria-checked={b.id === value} onClick={() => b.id !== value && onPick(b.id)}>
        <span className={`tile ${b.id}`} style={{ backgroundImage: `url(${BASE_MAPS.find((m) => m.id === b.id)?.preview})` }} aria-hidden="true" />
        {b.name}
      </button>
    ))}
  </div>
)

export function LayersSheet({ map, routes, activity, zoom, value, onChange, onClose }: Props) {
  const [page, setPage] = useState<'more' | 'legend' | null>(null)
  const [used, setUsed] = useState(value.overlays) // on at some time while it's open: switched off, a tile stays, to switch it on again
  const toggle = (id: string) => {
    setUsed((ids) => (ids.includes(id) ? ids : [...ids, id]))
    onChange({ ...value, overlays: value.overlays.includes(id) ? value.overlays.filter((o) => o !== id) : [...value.overlays, id] })
  }
  const [usedBase, setUsedBase] = useState(value.base) // one that isn't among the first, chosen while it's open: stays in the short sheet, as a layer does
  const bases = phoneBases(activity)
  const pickBase = (base: string) => {
    if (!bases.first.some((b) => b.id === base)) setUsedBase(base)
    onChange({ ...value, base })
  }
  const groups = moreLayers(activity)
  const tile = (id: (typeof PHONE_LAYERS)[number] | MoreLayer): Tile => {
    const on = value.overlays.includes(id)
    return { id, ...itemTile(id), about: LAYER_TEXT[id].about, on, far: zoom < (OVERLAYS.find((o) => o.id === id)?.minzoom ?? 0), flip: () => toggle(id) }
  }
  const buildings: Tile = { id: BUILDINGS_ID, label: BUILDINGS.label, about: BUILDINGS_TEXT.about, icon: <BuildingsIcon />, on: value.overlays.includes(BUILDINGS_ID), far: zoom < BUILDINGS.minzoom, flip: () => toggle(BUILDINGS_ID) }
  const borders: Tile = { id: CANTON_BORDERS, label: 'Canton borders', about: CANTONS_TEXT.about, icon: <span className="tile cantons" style={{ backgroundImage: `url(${CANTONS_PREVIEW})` }} />, on: value.overlays.includes(CANTON_BORDERS), flip: () => toggle(CANTON_BORDERS) }
  const mine: Tile = { id: 'my-hikes', label: 'My Hikes', about: LAYER_TEXT['my-hikes'].about, icon: <LevelLine color={MY_HIKES_COLOR} dashed />, on: value.overlays.includes('my-hikes'), flip: () => toggle('my-hikes') }
  // Opened: those that are on and can't be seen from here
  const sayFar = useEffectEvent(() => {
    const far = [...PHONE_LAYERS.filter((id) => isOn(activity, id)), ...groups.flatMap((g) => g.layers)].map(tile).concat(buildings).filter((t) => t.on && t.far).map((t) => t.label)
    if (far.length) notify(far.join(', '), { title: 'Zoom in to see:' })
  })
  useEffect(() => sayFar(), [])
  if (page === 'legend') {
    return (
      <BottomSheet key="legend" title="Legend" at="tools" onClose={onClose} onBack={() => setPage(null)}>
        <Legend map={map} on={{ ...routes, base: value.base, overlays: value.overlays, zoom }} />
      </BottomSheet>
    )
  }
  if (page === 'more') {
    const shown = groups.map((g) => ({ title: g.title, tiles: g.layers.map(tile) }))
    return (
      <BottomSheet key="more" title="More layers" at="tools" onClose={onClose} onBack={() => setPage(null)}>
        {bases.more.length > 0 && (
          <section aria-label="Base maps">
            <h3 className="m-rows-title">Base maps</h3>
            <Bases bases={bases.more} value={value.base} onPick={pickBase} />
          </section>
        )}
        <section aria-label="Borders">
          <h3 className="m-rows-title">Borders</h3>
          <Tiles tiles={[borders]} />
        </section>
        {shown.map((g) => (
          <section key={g.title} aria-label={g.title}>
            <h3 className="m-rows-title">{g.title}</h3>
            <Tiles tiles={g.tiles} />
          </section>
        ))}
      </BottomSheet>
    )
  }
  const hasMine = routes.myHikes && isOn(activity, 'my-hikes') // no tile before there's a hike to show
  const tiles: Tile[] = [
    ...PHONE_LAYERS.filter((id) => isOn(activity, id)).map(tile).flatMap((t) => (t.id === 'trails' && hasMine ? [t, mine] : [t])),
    buildings,
    ...groups.flatMap((g) => g.layers).filter((id) => used.includes(id) || value.overlays.includes(id)).map(tile),
    ...(used.includes(CANTON_BORDERS) || value.overlays.includes(CANTON_BORDERS) ? [borders] : []),
  ]
  return (
    <BottomSheet key="layers" title="Layers" at="tools" onClose={onClose}>
      <Bases bases={[...bases.first, ...ALL_BASES.filter((b) => !bases.first.some((f) => f.id === b.id) && (b.id === value.base || b.id === usedBase))]} value={value.base} onPick={pickBase} />
      <Tiles tiles={tiles} />
      <div className="m-more-layers">
        <Rows>
          <Row name="More layers" sub={bases.more.length ? 'Base maps, food, huts and more' : 'Food, huts and more'} onClick={() => setPage('more')} />
          <Row name="Legend" sub="What the lines, colours and signs mean" onClick={() => setPage('legend')} />
        </Rows>
      </div>
    </BottomSheet>
  )
}
