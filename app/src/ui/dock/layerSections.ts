// The Layers drawer's sections (ui/dock/LayersDrawer.tsx): the activity's dock folders, but the hiking day (it stays in
// the dock) and Draw new hike (in the My Hikes drawer). The base map's section is the base maps, Relief, Shadow,
// the canton borders and 3D buildings.

import type { Level } from '../../data_providers/swissmobility/api'
import { isOn, stackLabel, type Capability, type Activity, type OverlayCapability } from '../activities/activities'
import { LEVELS } from '../shared/levels'

export type LayerSection = { id: string; label: string; base: boolean; relief: boolean; rows: Capability[] }

const isLevel = (c: Capability): c is Level => LEVELS.some((l) => l.id === c)

/** The drawer's sections in the activity's order. myHikes: the My Hikes layer is built (FEATURES.myHikes). A folder
 *  left with nothing (only Draw) has no section; the base map's always has one. */
export function layerSections(activity: Activity, { myHikes = true }: { myHikes?: boolean } = {}): LayerSection[] {
  return activity.dock.flatMap((s) => {
    if (s.stack === 'day') return []
    const base = s.stack === 'base'
    const rows = s.items.filter((c) => c !== 'draw' && c !== 'relief' && (c !== 'my-hikes' || myHikes))
    if (!base && !rows.length) return []
    return [{ id: s.stack, label: stackLabel(s), base, relief: s.items.includes('relief'), rows: base ? [] : rows }]
  })
}

/** What the dock's Layers folder holds, in order: Shadow in every activity, Trails (the hiking trails), Webcams and Viewpoints in those that have them. The same for
 *  every activity for now; an activity's own choice would go here. */
export function dockLayers(activity: Activity): ('shadow' | OverlayCapability)[] {
  return ['shadow', ...(['trails', 'webcams', 'viewpoints'] as const).filter((c) => isOn(activity, c))]
}

export type DockGroup = { id: string; label: string; rows: ReturnType<typeof dockLayers> }

/** Those under the names of their groups, the drawer's sections, in the activity's order: Shadow in the base map's */
export function dockGroups(activity: Activity): DockGroup[] {
  const layers = dockLayers(activity)
  const folders = activity.dock.some((s) => s.stack === 'base') ? activity.dock : [{ stack: 'base', items: [] }, ...activity.dock]
  return folders.flatMap((s) => {
    const rows = layers.filter((c) => (c === 'shadow' ? s.stack === 'base' : s.items.includes(c)))
    return rows.length ? [{ id: s.stack, label: stackLabel(s), rows }] : []
  })
}

/** How many of a section's rows are on: its levels drawn, its overlays shown (the base map's: none counted) */
export function onCount(section: LayerSection, levels: readonly Level[], overlays: readonly string[]): number {
  return section.rows.filter((c) => (isLevel(c) ? levels.includes(c) : overlays.includes(c))).length
}

export { isLevel }
