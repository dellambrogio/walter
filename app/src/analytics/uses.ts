// Which features are in use, from App's state, by the names counted (analytics.ts)
import { useEffect } from 'react'
import { BASE_MAPS } from '../basemap/basemaps'
import type { LayerChoice } from '../layers/overlays'
import { OVERLAY_CAPABILITIES, type Activity } from '../ui/activities/activities'
import { countUse, type FeatureUse } from './analytics'

export type InUse = {
  activity: Pick<Activity, 'id' | 'custom'>
  layers: LayerChoice
  defaults: LayerChoice // the activity's own: those on from the start say nothing of what people choose
  stage: boolean
  trail: boolean
  myHike: boolean // a saved hike open
  drawing: boolean
  plan: boolean // an open hike's Plan, with its connections
  preview: boolean
  panorama: boolean
  myHikesList: boolean
}

export function usesOf(s: InUse): FeatureUse[] {
  const uses: FeatureUse[] = [`Activity: ${s.activity.custom ? 'custom' : s.activity.id}`]
  // Only ids Walter knows: the layers can come from a link
  if (s.layers.base !== s.defaults.base && BASE_MAPS.some((b) => b.id === s.layers.base)) uses.push(`Base map: ${s.layers.base}`)
  for (const id of OVERLAY_CAPABILITIES) if (s.layers.overlays.includes(id) && !s.defaults.overlays.includes(id)) uses.push(`Layer: ${id}`)
  if (s.stage) uses.push('Hike: stage')
  if (s.trail) uses.push('Hike: trail')
  if (s.myHike) uses.push('Hike: my hike')
  if (s.drawing) uses.push('Draw')
  if (s.plan) uses.push('Plan')
  if (s.preview) uses.push('Preview')
  if (s.panorama) uses.push('Panorama')
  if (s.myHikesList) uses.push('My Hikes')
  return uses
}

/** Counts what's in use, as it changes and when Walter is come back to (perhaps on another day) */
export function useCounting(inUse: InUse): void {
  const key = usesOf(inUse).join('\n')
  useEffect(() => {
    const count = () => {
      if (document.visibilityState === 'visible') countUse(key.split('\n') as FeatureUse[])
    }
    count()
    document.addEventListener('visibilitychange', count)
    return () => document.removeEventListener('visibilitychange', count)
  }, [key])
}
