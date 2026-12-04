// The visitor's own modes, made in the Modes dialog: kept in this browser only, like the layers and settings.

import { removeLayers } from '../../layers/overlays'
import { cleanMode, type Mode } from './modes'

const KEY = 'walter.modes'

/** The custom modes, in the order they were made; any that can't be read are skipped */
export function loadCustomModes(): Mode[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (!Array.isArray(raw)) return []
    const modes = raw.map(cleanMode).filter((m): m is Mode => m !== null)
    return modes.filter((m, i) => modes.findIndex((o) => o.id === m.id) === i)
  } catch {
    return [] // storage blocked or corrupt
  }
}

export function saveCustomModes(modes: Mode[]): void {
  try {
    if (modes.length) localStorage.setItem(KEY, JSON.stringify(modes))
    else localStorage.removeItem(KEY)
  } catch {
    // storage blocked: the modes last only this visit
  }
}

/** What a deleted mode leaves behind: its saved layers */
export const deleteCustomModeData = (id: string) => removeLayers(id)

/** Every custom mode and its layers gone (Delete my data) */
export function clearCustomModes(): void {
  for (const m of loadCustomModes()) removeLayers(m.id)
  saveCustomModes([])
}
