// The phone's layers: the map, the detailed national map or the satellite picture, 3D, and the few layers that help to find a hike; the others on a page of
// their own, More layers, from where one switched on joins the few. All are tiles to tap. Each one's icon is what the map draws, and the colours of the areas on are under
// them, so there's no legend of its own. The weather's layers are the Plan's matter.

import { useEffect, useEffectEvent, useState, type ReactNode } from 'react'
import { BASE_MAPS, CANTONS as CANTON_BORDERS, CANTONS_PREVIEW } from '../../basemap/basemaps'
import { OVERLAYS, type LayerChoice } from '../../layers/overlays'
import { isOn, type Activity } from '../activities/activities'
import { CANTONS_TEXT, LAYER_TEXT } from '../dock/layerSearch'
import { itemTile } from '../dock/tiles'
import { notify } from '../notification/notifications'
import { BottomSheet } from './BottomSheet'
import { LayerKey } from './LayerKey'
import { Row, Rows } from './MenuRows'
import { baseFor, moreLayers, PHONE_BASES, PHONE_LAYERS, phoneBase, type MoreLayer } from './phoneLayers'

type Props = { activity: Activity; zoom: number; value: LayerChoice; onChange: (value: LayerChoice) => void; onClose: () => void }

type Tile = { id: string; label: string; about: string; icon: ReactNode; on: boolean; far?: boolean; flip: () => void } // far: drawn only from closer

/** What it shows: a note for a few seconds, so it takes no room in the sheet and nothing moves under the finger */
const tap = (t: Tile) => {
  t.flip()
  notify(`${t.about}${t.far && !t.on ? ' · Zoom in to see it' : ''}`, { title: t.label })
}

const Tiles = ({ tiles }: { tiles: Tile[] }) => (
  <div className="m-tiles">
    {tiles.map((t) => (
      <button key={t.id} type="button" role="switch" aria-checked={t.on} onClick={() => tap(t)}>
        <span className="layer-row-icon" aria-hidden="true">{t.icon}</span>
        {t.label}
      </button>
    ))}
  </div>
)

export function LayersSheet({ activity, zoom, value, onChange, onClose }: Props) {
  const [more, setMore] = useState(false)
  const [used, setUsed] = useState(value.overlays) // on at some time while it's open: switched off, a tile stays, to switch it on again
  const toggle = (id: string) => {
    setUsed((ids) => (ids.includes(id) ? ids : [...ids, id]))
    onChange({ ...value, overlays: value.overlays.includes(id) ? value.overlays.filter((o) => o !== id) : [...value.overlays, id] })
  }
  const base = phoneBase(value.base)
  const groups = moreLayers(activity)
  const tile = (id: (typeof PHONE_LAYERS)[number] | MoreLayer): Tile => {
    const on = value.overlays.includes(id)
    return { id, ...itemTile(id), about: LAYER_TEXT[id].about, on, far: zoom < (OVERLAYS.find((o) => o.id === id)?.minzoom ?? 0), flip: () => toggle(id) }
  }
  // Opened: those that are on and can't be seen from here
  const sayFar = useEffectEvent(() => {
    const far = [...PHONE_LAYERS.filter((id) => isOn(activity, id)), ...groups.flatMap((g) => g.layers)].map(tile).filter((t) => t.on && t.far).map((t) => t.label)
    if (far.length) notify(far.join(', '), { title: 'Zoom in to see:' })
  })
  useEffect(() => sayFar(), [])
  if (more) {
    const shown = groups.map((g) => ({ title: g.title, tiles: g.layers.map(tile) }))
    return (
      <BottomSheet key="more" title="More layers" at="tools" onClose={onClose} onBack={() => setMore(false)}>
        {shown.map((g) => (
          <section key={g.title} aria-label={g.title}>
            <h3 className="m-rows-title">{g.title}</h3>
            <Tiles tiles={g.tiles} />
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
    <BottomSheet key="layers" title="Layers" at="tools" onClose={onClose}>
      <div className="m-tiles m-bases" role="radiogroup" aria-label="Base map">
        {PHONE_BASES.map((b) => (
          <button key={b.id} type="button" role="radio" aria-checked={b.id === base} onClick={() => b.id !== base && onChange({ ...value, base: baseFor(b.id, activity) })}>
            <span className={`tile ${baseFor(b.id, activity)}`} style={{ backgroundImage: `url(${BASE_MAPS.find((m) => m.id === baseFor(b.id, activity))?.preview})` }} aria-hidden="true" />
            {b.name}
          </button>
        ))}
      </div>
      <Tiles tiles={tiles} />
      {groups.length > 0 && (
        <div className="m-more-layers">
          <Rows><Row name="More layers" sub={groups.map((g) => g.title).join(', ')} onClick={() => setMore(true)} /></Rows>
        </div>
      )}
      {tiles.filter((t) => t.on).map((t) => <LayerKey key={t.id} id={t.id} label={t.label} />)}
    </BottomSheet>
  )
}
