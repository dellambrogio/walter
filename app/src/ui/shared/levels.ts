import type { Level } from '../../data_providers/swissmobility/api'

// Categorical slots 1-3 of the dataviz reference palette, validated all-pairs (map) on the light
// swisstopo basemap. No 4th hue passes, so accessible (barrier-free) routes are a dashed neutral line instead, and the
// winter trails share one violet: snowshoe solid, winter hiking dashed (off by default, and rarely shown
// together with the summer routes). The basemap stays light in dark mode, so these are not re-stepped for dark.
// `short`: the label under its tile in the layers widget, where the full one doesn't fit
export const LEVELS: { id: Level; label: string; short?: string; color: string; dashed?: boolean }[] = [
  { id: 'national', label: 'National', color: '#2a78d6' },
  { id: 'regional', label: 'Regional', color: '#eb6834' },
  { id: 'local', label: 'Local', color: '#1baf7a' },
  { id: 'handicap', label: 'Accessible', color: '#52514e', dashed: true },
  { id: 'snowshoe', label: 'Snowshoe', color: '#7a4fd0' },
  { id: 'winter', label: 'Winter hiking', short: 'Winter', color: '#7a4fd0', dashed: true },
]

/** The levels drawn as a dashed line */
export const DASHED: Level[] = LEVELS.filter((l) => l.dashed).map((l) => l.id)
/** The winter trails: one stage each, named "trail" rather than "route" */
export const WINTER: Level[] = ['snowshoe', 'winter']

export const levelColor = (level: Level) => LEVELS.find((l) => l.id === level)!.color
export const levelLabel = (level: Level) => LEVELS.find((l) => l.id === level)!.label

export const DEFAULT_LEVELS: Level[] = ['national', 'regional', 'local']
