// The visitor's own activities, made in the Activities dialog: kept in this browser only, like the layers and settings.

import { removeLayers } from '../../layers/overlays'
import { cleanActivity, type Activity } from './activities'

const KEY = 'walter.activities'

/** The custom activities, in the order they were made; any that can't be read are skipped */
export function loadCustomActivities(): Activity[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (!Array.isArray(raw)) return []
    const activities = raw.map(cleanActivity).filter((m): m is Activity => m !== null)
    return activities.filter((m, i) => activities.findIndex((o) => o.id === m.id) === i)
  } catch {
    return [] // storage blocked or corrupt
  }
}

export function saveCustomActivities(activities: Activity[]): void {
  try {
    if (activities.length) localStorage.setItem(KEY, JSON.stringify(activities))
    else localStorage.removeItem(KEY)
  } catch {
    // storage blocked: the activities last only this visit
  }
}

/** What a deleted activity leaves behind: its saved layers */
export const deleteCustomActivityData = (id: string) => removeLayers(id)

/** Every custom activity and its layers gone (Delete my data) */
export function clearCustomActivities(): void {
  for (const m of loadCustomActivities()) removeLayers(m.id)
  saveCustomActivities([])
}
