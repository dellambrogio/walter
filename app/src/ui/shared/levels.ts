import type { Level } from '../../data_providers/swissmobility/api'

// National, regional and local are ranked, so they are one sequential green, darker for the higher level (light
// colours for low, dark for high: colours.md), and wider too (stages.ts). National and regional hold white route
// numbers; local is too light for them, so its number is dark (stages.ts). Regional is a yellower green than the
// cross-country ski trails' (#0b7a3e). Accessible (barrier-free) routes are a dashed neutral line, and the
// winter trails share one violet: snowshoe solid, winter hiking dashed (off by default, and rarely shown
// together with the summer routes). The basemap stays light in dark mode, so these are not re-stepped for dark.
// `short`: the label under its tile in the layers widget, where the full one doesn't fit
export const LEVELS: { id: Level; label: string; short?: string; color: string; dashed?: boolean }[] = [
  { id: 'national', label: 'National', color: '#1a6630' },
  { id: 'regional', label: 'Regional', color: '#2e8b3a' },
  { id: 'local', label: 'Local', color: '#4caf50' },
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
