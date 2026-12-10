// The visitor's own presets, made in the Presets dialog: kept in this browser only, like the layers and settings.

import { removeLayers } from '../../layers/overlays'
import { cleanPreset, type Preset } from './presets'

const KEY = 'walter.presets'

/** The custom presets, in the order they were made; any that can't be read are skipped */
export function loadCustomPresets(): Preset[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (!Array.isArray(raw)) return []
    const presets = raw.map(cleanPreset).filter((m): m is Preset => m !== null)
    return presets.filter((m, i) => presets.findIndex((o) => o.id === m.id) === i)
  } catch {
    return [] // storage blocked or corrupt
  }
}

export function saveCustomPresets(presets: Preset[]): void {
  try {
    if (presets.length) localStorage.setItem(KEY, JSON.stringify(presets))
    else localStorage.removeItem(KEY)
  } catch {
    // storage blocked: the presets last only this visit
  }
}

/** What a deleted preset leaves behind: its saved layers */
export const deleteCustomPresetData = (id: string) => removeLayers(id)

/** Every custom preset and its layers gone (Delete my data) */
export function clearCustomPresets(): void {
  for (const m of loadCustomPresets()) removeLayers(m.id)
  saveCustomPresets([])
}
