// The phone's layers: the map or the satellite picture, 3D, and the few layers that help to find a hike. Each row's icon is what the map
// draws, so there's no legend of its own. The weather's layers are the Plan's matter, the others the desktop's.

import { CANTONS as CANTON_BORDERS, CANTONS_PREVIEW } from '../../basemap/basemaps'
import type { LayerChoice } from '../../layers/overlays'
import { isOn, type Activity } from '../activities/activities'
import { LayerRow } from '../dock/LayersDrawer'
import { itemTile } from '../dock/tiles'
import { BottomSheet } from './BottomSheet'
import { PHONE_LAYERS } from './phoneLayers'

type Props = { activity: Activity; value: LayerChoice; onChange: (value: LayerChoice) => void; onClose: () => void }

export function LayersSheet({ activity, value, onChange, onClose }: Props) {
  const toggle = (id: string) => onChange({ ...value, overlays: value.overlays.includes(id) ? value.overlays.filter((o) => o !== id) : [...value.overlays, id] })
  const satellite = value.base === 'aerial'
  const flat = activity.id === 'winter' ? 'color-winter' : 'color'
  return (
    <BottomSheet title="Layers" onClose={onClose}>
      <div className="m-seg" role="radiogroup" aria-label="Base map">
        <button type="button" role="radio" aria-checked={!satellite} onClick={() => satellite && onChange({ ...value, base: flat })}>Map</button>
        <button type="button" role="radio" aria-checked={satellite} onClick={() => onChange({ ...value, base: 'aerial' })}>Satellite</button>
      </div>
      <LayerRow label="3D mountains" on={value.terrain} onClick={() => onChange({ ...value, terrain: !value.terrain })}><span className="m-3d">3D</span></LayerRow>
      {PHONE_LAYERS.filter((id) => isOn(activity, id)).map((id) => (
        <LayerRow key={id} label={itemTile(id).label} on={value.overlays.includes(id)} onClick={() => toggle(id)}>{itemTile(id).icon}</LayerRow>
      ))}
      <LayerRow label="Canton borders" on={value.overlays.includes(CANTON_BORDERS)} onClick={() => toggle(CANTON_BORDERS)}>
        <span className="tile cantons" style={{ backgroundImage: `url(${CANTONS_PREVIEW})` }} />
      </LayerRow>
    </BottomSheet>
  )
}
