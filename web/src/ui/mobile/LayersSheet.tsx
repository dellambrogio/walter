// The phone's layers: the map, the detailed national map or the satellite picture, 3D, and the few layers that help to find a hike; the others on a page of
// their own, More layers, from where one switched on joins the few. All are tiles to tap. Each one's icon is what the map draws, and the colours of the areas on are under
// them, so there's no legend of its own. The weather's layers are the Plan's matter.

import { useState, type ReactNode } from 'react'
import { BASE_MAPS, CANTONS as CANTON_BORDERS, CANTONS_PREVIEW } from '../../basemap/basemaps'
import { OVERLAYS, type LayerChoice } from '../../layers/overlays'
import { isOn, type Activity } from '../activities/activities'
import { CANTONS_TEXT, LAYER_TEXT } from '../dock/layerSearch'
import { itemTile } from '../dock/tiles'
import { BottomSheet } from './BottomSheet'
import { LayerKey } from './LayerKey'
import { Row, Rows } from './MenuRows'
import { baseFor, moreLayers, PHONE_BASES, PHONE_LAYERS, phoneBase, type MoreLayer } from './phoneLayers'

type Props = { activity: Activity; zoom: number; value: LayerChoice; onChange: (value: LayerChoice) => void; onClose: () => void }

type Tile = { id: string; label: string; about: string; icon: ReactNode; on: boolean; far?: boolean; flip: () => void } // far: on, but drawn only from closer

const Tiles = ({ tiles, onTap }: { tiles: Tile[]; onTap: (id: string) => void }) => (
  <div className="m-tiles">
    {tiles.map((t) => (
      <button key={t.id} type="button" role="switch" aria-checked={t.on} onClick={() => { t.flip(); onTap(t.id) }}>
        <span className="layer-row-icon" aria-hidden="true">{t.icon}</span>
        {t.label}
      </button>
    ))}
  </div>
)

export function LayersSheet({ activity, zoom, value, onChange, onClose }: Props) {
  const [more, setMore] = useState(false)
  const [tapped, setTapped] = useState<string | null>(null) // the last one, on the page that's open
  const [taps, setTaps] = useState(0) // each tap shows its note anew
  const [used, setUsed] = useState(value.overlays) // on at some time while it's open: switched off, a tile stays, to switch it on again
  const toggle = (id: string) => {
    setUsed((ids) => (ids.includes(id) ? ids : [...ids, id]))
    onChange({ ...value, overlays: value.overlays.includes(id) ? value.overlays.filter((o) => o !== id) : [...value.overlays, id] })
  }
  const tap = (id: string) => {
    setTapped(id)
    setTaps((n) => n + 1)
  }
  const go = (toMore: boolean) => {
    setTapped(null)
    setMore(toMore)
  }
  const base = phoneBase(value.base)
  const groups = moreLayers(activity)
  const tile = (id: (typeof PHONE_LAYERS)[number] | MoreLayer): Tile => {
    const on = value.overlays.includes(id)
    return { id, ...itemTile(id), about: LAYER_TEXT[id].about, on, far: on && zoom < (OVERLAYS.find((o) => o.id === id)?.minzoom ?? 0), flip: () => toggle(id) }
  }
  /** What the one just tapped shows: a note over the sheet's bottom for a few seconds, so it takes no room and nothing moves under the finger */
  const about = (tiles: Tile[]) => {
    const last = tiles.find((t) => t.id === tapped)
    const far = tiles.filter((t) => t.far).map((t) => t.label)
    return (
      <p className="m-tile-about" role="status">
        {last ? <span key={taps}><b>{last.label}</b> {last.about}{last.far && ' · Zoom in to see it'}</span> : far.length > 0 && <span key="far">Zoom in to see: {far.join(', ')}</span>}
      </p>
    )
  }
  if (more) {
    const shown = groups.map((g) => ({ title: g.title, tiles: g.layers.map(tile) }))
    return (
      <BottomSheet key="more" title="More layers" at="tools" onClose={onClose} onBack={() => go(false)} foot={about(shown.flatMap((g) => g.tiles))}>
        {shown.map((g) => (
          <section key={g.title} aria-label={g.title}>
            <h3 className="m-rows-title">{g.title}</h3>
            <Tiles tiles={g.tiles} onTap={tap} />
          </section>
        ))}
      </BottomSheet>
    )
  }
  const tiles: Tile[] = [
    { id: '3d', label: '3D mountains', about: 'The map tilted, the mountains standing up', icon: <span className="m-3d">3D</span>, on: value.terrain, flip: () => onChange({ ...value, terrain: !value.terrain }) },
    ...PHONE_LAYERS.filter((id) => isOn(activity, id)).map(tile),
    { id: CANTON_BORDERS, label: 'Canton borders', about: CANTONS_TEXT.about, icon: <span className="tile cantons" style={{ backgroundImage: `url(${CANTONS_PREVIEW})` }} />, on: value.overlays.includes(CANTON_BORDERS), flip: () => toggle(CANTON_BORDERS) },
    ...groups.flatMap((g) => g.layers).filter((id) => used.includes(id) || value.overlays.includes(id)).map(tile),
  ]
  return (
    <BottomSheet key="layers" title="Layers" at="tools" onClose={onClose} foot={about(tiles)}>
      <div className="m-tiles m-bases" role="radiogroup" aria-label="Base map">
        {PHONE_BASES.map((b) => (
          <button key={b.id} type="button" role="radio" aria-checked={b.id === base} onClick={() => b.id !== base && onChange({ ...value, base: baseFor(b.id, activity) })}>
            <span className={`tile ${baseFor(b.id, activity)}`} style={{ backgroundImage: `url(${BASE_MAPS.find((m) => m.id === baseFor(b.id, activity))?.preview})` }} aria-hidden="true" />
            {b.name}
          </button>
        ))}
      </div>
      <Tiles tiles={tiles} onTap={tap} />
      {groups.length > 0 && (
        <div className="m-more-layers">
          <Rows><Row name="More layers" sub={groups.map((g) => g.title).join(', ')} onClick={() => go(true)} /></Rows>
        </div>
      )}
      {tiles.filter((t) => t.on).map((t) => <LayerKey key={t.id} id={t.id} label={t.label} />)}
    </BottomSheet>
  )
}
