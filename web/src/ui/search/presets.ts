// The filter presets: three of Walter's (Easy going, Good workout, Big day) and those the visitor saved
// (storage/filterPresets.ts). A preset sets every filter, those it doesn't name to any; the search, the levels and the
// hiking day aren't filters of the drawer, so it leaves them. Which one is on isn't kept anywhere: it's the one whose
// filters are those set, so a link, Back or a slider put back finds it again.

import { useMemo, useSyncExternalStore } from 'react'
import type { Level } from '../../data_providers/swissmobility/api'
import { loadPresets, onPresetsChange, removePreset, savePreset, type PresetFor, type SavedPreset } from '../../storage/filterPresets'
import { WINTER } from '../shared/levels'
import { BOUNDS, DEFAULT_FILTERS, readParams, writeParams, type Filters } from './filters'
import { hikeParts, rideParts, trailParts } from './filterText'
import { DEFAULT_RIDE_FILTERS, readRideParams, RIDE_BOUNDS, writeRideParams, type RideFilters } from './rideFilters'
import { DEFAULT_TRAIL_FILTERS, readTrailParams, TRAIL_BOUNDS, writeTrailParams, type TrailFilters } from './trailFilters'

export type Preset<F> = { id: string; name: string; saved: boolean; values: F }

type HikeValues = Omit<Filters, 'text' | 'levels' | 'wxDay' | 'canton'>
/** The hikes' filters that are the drawer's, and so a preset's */
export function hikeValues(f: Filters): HikeValues {
  const { text: _text, levels: _levels, wxDay: _wxDay, canton: _canton, ...values } = f
  return values
}
const NO_FILTERS = hikeValues(DEFAULT_FILTERS)

// In winter a hike is short: half of them are under 2 h, and none has 6 h and 1000 m up
const isWinter = (levels: Level[]) => levels.length > 0 && levels.every((l) => WINTER.includes(l))

const { max: LONG } = BOUNDS.time // a range's end: and more
const { max: HIGH } = BOUNDS.ascent

/** Walter's own for the hikes, by the levels on */
export function hikePresets(levels: Level[]): Preset<HikeValues>[] {
  const winter = isWinter(levels)
  const preset = (id: string, name: string, values: Partial<HikeValues>) => ({ id, name, saved: false, values: { ...NO_FILTERS, ...values } })
  return [
    preset('easy', 'Easy going', winter ? { time: [0, 1.5], ascent: [0, 150] } : { time: [0, 3], ascent: [0, 300], technique: ['easy'] }),
    preset('workout', 'Good workout', winter ? { time: [1.5, 3.5], ascent: [150, 500] } : { time: [3, 6], ascent: [300, 1000] }),
    preset('big', 'Big day', winter ? { time: [3.5, LONG], ascent: [500, HIGH] } : { time: [6, LONG], ascent: [1000, HIGH] }),
  ]
}

/** And for the trails: by length, as half of them have no ascent */
export const TRAIL_PRESETS: Preset<TrailFilters>[] = [
  { id: 'easy', name: 'Easy going', saved: false, values: { ...DEFAULT_TRAIL_FILTERS, km: [0, 6], difficulty: ['easy'] } },
  { id: 'workout', name: 'Good workout', saved: false, values: { ...DEFAULT_TRAIL_FILTERS, km: [6, 15] } },
  { id: 'big', name: 'Big day', saved: false, values: { ...DEFAULT_TRAIL_FILTERS, km: [15, TRAIL_BOUNDS.km.max] } },
]

/** And for the rides: by time, as a km is another on a mountain bike */
export const RIDE_PRESETS: Preset<RideFilters>[] = [
  { id: 'easy', name: 'Easy going', saved: false, values: { ...DEFAULT_RIDE_FILTERS, time: [0, 2.5], ascent: [0, 400] } },
  { id: 'workout', name: 'Good workout', saved: false, values: { ...DEFAULT_RIDE_FILTERS, time: [2.5, 5] } },
  { id: 'big', name: 'Big day', saved: false, values: { ...DEFAULT_RIDE_FILTERS, time: [5, RIDE_BOUNDS.time.max] } },
]

/** The same filters, in whatever order their choices were picked */
export function sameFilters<F extends object>(a: F, b: F): boolean {
  const text = (v: unknown) => JSON.stringify(Array.isArray(v) ? v.map(String).sort() : v)
  return (Object.keys(a) as (keyof F)[]).every((k) => text(a[k]) === text(b[k]))
}

/** The levels changed (another activity, the Layers drawer): one of Walter's presets on goes on as that season's */
export function withLevels(f: Filters, levels: Level[]): Filters {
  const on = hikePresets(f.levels).find((p) => sameFilters(p.values, hikeValues(f)))
  const next = hikePresets(levels).find((p) => p.id === on?.id)
  return { ...f, ...next?.values, levels }
}

const toHike = (p: SavedPreset): Preset<HikeValues> => ({ id: `saved:${p.name}`, name: p.name, saved: true, values: hikeValues(readParams(new URLSearchParams(p.filters))) })
const toTrail = (p: SavedPreset): Preset<TrailFilters> => ({ id: `saved:${p.name}`, name: p.name, saved: true, values: readTrailParams(new URLSearchParams(p.filters)) })
const toRide = (p: SavedPreset): Preset<RideFilters> => ({ id: `saved:${p.name}`, name: p.name, saved: true, values: readRideParams(new URLSearchParams(p.filters)) })

/** What the preset chip and the Filters drawer share, whichever filters they're for */
export type PresetControls = {
  presets: { id: string; name: string; saved: boolean; about: string }[]
  current: string | null // the preset on
  count: number // how many filters are set
  pick: (id: string) => void // again: no filters
  clear: () => void
  save: (name: string) => boolean // the filters as they are; false: the browser didn't keep it
  remove: (id: string) => void
}

function controls<F extends object>(what: PresetFor, presets: Preset<F>[], values: F, none: F, count: number, about: (values: F) => string[], params: (values: F) => string, set: (values: F) => void): PresetControls {
  const current = presets.find((p) => sameFilters(p.values, values))?.id ?? null
  const clear = () => set(none)
  return {
    presets: presets.map((p) => ({ id: p.id, name: p.name, saved: p.saved, about: about(p.values).join(' · ') })),
    current,
    count,
    clear,
    pick: (id) => {
      const preset = presets.find((p) => p.id === id)
      if (id === current) clear()
      else if (preset) set(preset.values)
    },
    save: (name) => savePreset({ for: what, name, filters: params(values) }),
    remove: (id) => {
      const preset = presets.find((p) => p.id === id && p.saved)
      if (preset) removePreset(what, preset.name)
    },
  }
}

const useSaved = () => useSyncExternalStore(onPresetsChange, loadPresets)

export function useHikePresets(filters: Filters, count: number, onChange: (filters: Filters) => void): PresetControls {
  const saved = useSaved()
  const presets = useMemo(() => [...hikePresets(filters.levels), ...saved.filter((p) => p.for === 'hikes').map(toHike)], [filters.levels, saved])
  const params = (values: HikeValues) => {
    const out = new URLSearchParams()
    writeParams({ ...DEFAULT_FILTERS, ...values }, out)
    return out.toString()
  }
  return controls('hikes', presets, hikeValues(filters), NO_FILTERS, count, (v) => hikeParts({ ...DEFAULT_FILTERS, ...v }), params, (v) => onChange({ ...filters, ...v }))
}

export function useTrailPresets(filters: TrailFilters, count: number, onChange: (filters: TrailFilters) => void): PresetControls {
  const saved = useSaved()
  const presets = useMemo(() => [...TRAIL_PRESETS, ...saved.filter((p) => p.for === 'trails').map(toTrail)], [saved])
  const params = (values: TrailFilters) => {
    const out = new URLSearchParams()
    writeTrailParams(values, out)
    return out.toString()
  }
  return controls('trails', presets, filters, DEFAULT_TRAIL_FILTERS, count, trailParts, params, onChange)
}

export function useRidePresets(filters: RideFilters, onChange: (filters: RideFilters) => void): PresetControls {
  const saved = useSaved()
  const presets = useMemo(() => [...RIDE_PRESETS, ...saved.filter((p) => p.for === 'rides').map(toRide)], [saved])
  const params = (values: RideFilters) => {
    const out = new URLSearchParams()
    writeRideParams(values, out)
    return out.toString()
  }
  return controls('rides', presets, filters, DEFAULT_RIDE_FILTERS, rideParts(filters).length, rideParts, params, onChange)
}
