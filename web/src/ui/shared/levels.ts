import type { Level } from '../../data_providers/swissmobility/api'

// National, regional and local are ranked, so they are one sequential green, darker for the higher level (light
// colours for low, dark for high: colours.md), and wider too (stages.ts). National and regional hold white route
// numbers; local is too light for them, so its number is dark (stages.ts). Regional is a yellower green than the
// cross-country ski trails' turquoise (#0a9d95). Accessible (barrier-free) routes are a dashed dark green,
// darker than national's, the dash telling them apart. The winter
// trails are pinks (off by default, and rarely shown together with the summer routes): snowshoe a darker old rose,
// solid, with white numbers; winter hiking a lighter pink, dashed, with dark numbers (stages.ts). Both stay rosier
// and duller than My hikes' magenta (#a8329b, walter.md). The basemap stays light in dark mode, so these are not re-stepped for dark.
// `short`: the label under its tile in the layers widget, where the full one doesn't fit
export const LEVELS: { id: Level; label: string; short?: string; color: string; dashed?: boolean }[] = [
  { id: 'national', label: 'National', color: '#1a6630' },
  { id: 'regional', label: 'Regional', color: '#2e8b3a' },
  { id: 'local', label: 'Local', color: '#4caf50' },
  { id: 'handicap', label: 'Accessible', color: '#0e4a26', dashed: true },
  { id: 'snowshoe', label: 'Snowshoe', color: '#a8566e' },
  { id: 'winter', label: 'Winter hiking', short: 'Winter', color: '#e8a0b4', dashed: true },
]

/** The levels drawn as a dashed line */
export const DASHED: Level[] = LEVELS.filter((l) => l.dashed).map((l) => l.id)
/** The winter trails: one stage each, named "trail" rather than "route" */
export const WINTER: Level[] = ['snowshoe', 'winter']

export const levelColor = (level: Level) => LEVELS.find((l) => l.id === level)!.color
export const levelLabel = (level: Level) => LEVELS.find((l) => l.id === level)!.label

// Hiking's at first: its routes and the accessible ones (Winter hiking has none of them, so all its own)
export const DEFAULT_LEVELS: Level[] = ['national', 'regional', 'local', 'handicap']
