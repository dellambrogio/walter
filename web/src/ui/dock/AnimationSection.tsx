// The Layers drawer's last section, Animation: what moves on the map. Animate map (the same switch as in the dock's
// Layers) over all of it, then each kind of its own. Kept in this browser, the same in every activity.

import { useEffect, useState, type ReactNode } from 'react'
import { ANIMATED, loadAnimated, loadAnimation, onAnimationChange, saveAnimated, saveAnimation, type Animated } from '../../storage/store'
import { isOn, type Activity } from '../activities/activities'
import { AnimateMapIcon } from '../map/MapControls'
import { GalleryIconView } from './gallery'
import { BusIcon, WildlifeIcon } from './icons'
import { found } from './layerSearch'
import { LayerRow } from './LayersDrawer'

const ROWS: Record<Animated, { label: string; note: string; icon: ReactNode }> = {
  dogs: { label: 'Guardian dogs', note: 'With the Guardian dogs layer on, zoomed in', icon: <GalleryIconView icon="dog:amber" /> },
  wildlife: { label: 'Wildlife', note: 'With the Wildlife areas layer on, zoomed in', icon: <WildlifeIcon /> },
  birds: { label: 'Birds', note: 'Around the peaks, zoomed in', icon: <GalleryIconView icon="bird:blue" /> },
  transport: { label: 'Public transport', note: 'Trains, buses, boats and lifts on the selected route', icon: <BusIcon /> },
  hikers: { label: 'Hikers, cyclists, skiers', note: 'On the selected route, skaters too', icon: <GalleryIconView icon="boot:green" /> },
  precipitation: { label: 'Rain and snow', note: 'Falling from the clouds: with the Clouds layer on, in 3D', icon: <GalleryIconView icon="cloud-rain:blue" /> },
}

const ALL = { label: 'Animate map', note: 'All of these, and the clouds drifting' }

const read = () => ({ all: loadAnimation(), on: ANIMATED.filter(loadAnimated) })

/** query: the drawer's search, only the rows it finds; Animate map with any of them, as they need it on */
export function AnimationSection({ activity, query = '' }: { activity: Activity; query?: string }) {
  const [animation, setAnimation] = useState(read)
  useEffect(() => onAnimationChange(() => setAnimation(read())), [])
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  // The dogs, the wildlife, the rain and snow come with their layer: not in an activity without it
  const kinds = ANIMATED.filter((k) => {
    const layer = k === 'precipitation' ? 'clouds' : k === 'dogs' || k === 'wildlife' ? k : null
    return !layer || isOn(activity, layer)
  })
  const rows = kinds.filter((k) => found(query, 'Animation', ROWS[k].label, ROWS[k].note))
  const n = animation.all && !reduced ? rows.filter((k) => animation.on.includes(k)).length : 0
  if (!rows.length && !found(query, 'Animation', ALL.label, ALL.note)) return null
  return (
    <section className="layer-section" aria-label="Animation">
      <h3>
        Animation
        {n > 0 && <span className="layer-count"> · {n}</span>}
      </h3>
      <LayerRow label={ALL.label} note={ALL.note} on={animation.all} unavailable={reduced ? 'Your device asks for reduced motion' : undefined} onClick={() => saveAnimation(!animation.all)}>
        <AnimateMapIcon />
      </LayerRow>
      {/* Animate map off, or not possible: the rows greyed out, their switches kept as they were */}
      <fieldset className="animation-kinds" aria-label="What moves" disabled={reduced || !animation.all}>
        {rows.map((kind) => {
          const on = animation.on.includes(kind)
          const { label, note, icon } = ROWS[kind]
          return (
            <LayerRow key={kind} label={label} note={note} on={on} onClick={() => saveAnimated(kind, !on)}>
              {icon}
            </LayerRow>
          )
        })}
      </fieldset>
    </section>
  )
}
