// Modes: summer, winter. A mode is a name, the capabilities it turns on (everything else is off: not in the dock,
// not on the map, not offered in the panels), and the layout of the dock: its stacks, in order, and what each holds.
// Add a mode by adding one here; the dock's mode switcher lists them all.

import type { Level } from '../../data_providers/swissmobility/api'
import { DEFAULT_LEVELS, LEVELS } from '../shared/levels'

// What a mode can turn on or off
export const OVERLAY_CAPABILITIES = [
  'relief', // in the base map stack
  'trails', 'closures', 'steep', 'wildlife', // hiking trails
  'weather', 'stops', 'lifts', 'carsharing', 'webcams', 'huts', // services
  'mountainhuts', 'water', 'viewpoints', 'picnic', 'shelters', // places
  'my-hikes', // the saved hikes on the map, and the My Hikes panel
] as const
export const ACTION_CAPABILITIES = [
  'draw', // Draw new hike, in the My Hikes stack
  'copy', // Copy to My Hikes, in the stage panel
  'photos', // the selected stage's photos
] as const
export type OverlayCapability = (typeof OVERLAY_CAPABILITIES)[number]
export type Capability = Level | OverlayCapability | (typeof ACTION_CAPABILITIES)[number]
export const CAPABILITIES: readonly Capability[] = [...LEVELS.map((l) => l.id), ...OVERLAY_CAPABILITIES, ...ACTION_CAPABILITIES]

// The dock: stacks of tiles. The hiking day and the base map are always there, wherever the layout puts them.
export type StackId = 'day' | 'base' | 'hikes' | 'trails' | 'mine' | 'services' | 'places'
export type DockStack = { stack: StackId; label?: string; items: Capability[] } // label: instead of the stack's own
export type DockLayout = DockStack[]

export type Mode = { id: string; name: string; capabilities: Capability[]; dock: DockLayout }

const SUMMER_DOCK: DockLayout = [
  { stack: 'day', items: [] },
  { stack: 'base', items: ['relief'] },
  { stack: 'hikes', items: ['national', 'regional', 'local', 'handicap'] },
  { stack: 'trails', items: ['trails', 'closures', 'steep', 'wildlife'] },
  { stack: 'mine', items: ['draw', 'my-hikes'] },
  { stack: 'services', items: ['weather', 'stops', 'lifts', 'carsharing', 'webcams', 'huts'] },
  { stack: 'places', items: ['mountainhuts', 'water', 'viewpoints', 'picnic', 'shelters'] },
]

const WINTER_DOCK: DockLayout = [
  { stack: 'day', items: [] },
  { stack: 'base', items: ['relief'] },
  { stack: 'hikes', label: 'Snow trails', items: ['snowshoe', 'winter'] },
  { stack: 'trails', label: 'Terrain', items: ['steep', 'wildlife'] },
  { stack: 'services', items: ['weather', 'stops', 'lifts', 'webcams', 'huts'] },
  { stack: 'mine', items: ['my-hikes'] },
  { stack: 'places', items: ['mountainhuts', 'viewpoints', 'shelters'] },
]

/** A mode's capabilities: what its dock holds, and the actions it allows */
const withDock = (dock: DockLayout, actions: Capability[]) => [...dock.flatMap((s) => s.items), ...actions]

export const MODES: Mode[] = [
  { id: 'summer', name: 'Summer', dock: SUMMER_DOCK, capabilities: withDock(SUMMER_DOCK, ['copy', 'photos']) },
  // Drawing and copying route on the summer hiking trails, so they are off in winter
  { id: 'winter', name: 'Winter', dock: WINTER_DOCK, capabilities: withDock(WINTER_DOCK, ['photos']) },
]
export const DEFAULT_MODE = MODES[0]

export const modeById = (id: string | null) => MODES.find((m) => m.id === id) ?? null
export const isOn = (mode: Mode, capability: Capability) => mode.capabilities.includes(capability)

/** The levels and overlays chosen, with those the mode turns off dropped. Overlays that aren't capabilities (none
 *  yet) stay. When none of the chosen levels is left, the mode's usual ones: the default levels it has, else all
 *  it has. */
export function fitToMode(mode: Mode, levels: Level[], overlays: string[]): { levels: Level[]; overlays: string[] } {
  const on = (c: string) => !CAPABILITIES.includes(c as Capability) || isOn(mode, c as Capability)
  const modeLevels = LEVELS.map((l) => l.id).filter(on)
  let kept = levels.filter(on)
  if (!kept.length && levels.length) kept = DEFAULT_LEVELS.filter(on).length ? DEFAULT_LEVELS.filter(on) : modeLevels
  return { levels: kept, overlays: overlays.filter(on) }
}

// Remembered per browser, like the layers; a link's mode=winter wins
const KEY = 'walter.mode'

export function loadMode(): Mode {
  try {
    return modeById(localStorage.getItem(KEY)) ?? DEFAULT_MODE
  } catch {
    return DEFAULT_MODE // storage blocked
  }
}

export function saveMode(mode: Mode): void {
  try {
    localStorage.setItem(KEY, mode.id)
  } catch {
    // storage blocked: the mode just isn't remembered
  }
}
