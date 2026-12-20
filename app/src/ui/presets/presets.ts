// Presets: summer, winter and the other sports (built in), and the visitor's own (custom, made in the Presets dialog, kept in this browser:
// customPresets.ts). A preset is a name, the capabilities it turns on (everything else is off: not in the Layers
// drawer, not on the map, not offered in the panels), and its folders ("stacks", in `dock` for the links and what
// this browser keeps): in order, and what each holds. The hiking day's is the dock's calendar, the others are the
// Layers drawer's sections. Add a built-in preset by adding one here, with what it holds: its folders are its tiles'
// categories (CATEGORY). The preset switcher lists them all.

import type { Level } from '../../data_providers/swissmobility/api'
import { DEFAULT_LEVELS, LEVELS } from '../shared/levels'
import { parseGallery, galleryIcon, type GalleryIcon } from './gallery'
import { BASE_MAPS } from '../../basemap/basemaps'

// What a preset can turn on or off
export const OVERLAY_CAPABILITIES = [
  'relief', // in the base map stack
  'trails', 'closures', 'steep', 'wildlife', 'dogs', 'parks', 'forest', 'trees', 'vegetation', // hiking trails
  'cycling', 'mtb', 'skating', 'xcski', 'sledging', // the other sports' routes
  'weather', 'clouds', 'fog', 'snow', 'wind', 'avalanches', 'stops', 'lifts', 'carsharing', 'webcams', 'huts',
  'mountainhuts', 'water', 'viewpoints', 'picnic', 'shelters', // places (OpenStreetMap)
  'hotels', 'guesthouses', 'camping', 'bikerental', 'skirental', 'centres', 'swimming', 'sights', 'toilets',
  'my-hikes', // the saved hikes on the map, and the My Hikes panel
] as const
export const ACTION_CAPABILITIES = [
  'draw', // Draw new hike, in the My Hikes stack
  'copy', // Clone to My Hikes, in the stage panel's toolbar
  'photos', // the selected stage's photos
] as const
export type OverlayCapability = (typeof OVERLAY_CAPABILITIES)[number]
export type Capability = Level | OverlayCapability | (typeof ACTION_CAPABILITIES)[number]
export const CAPABILITIES: readonly Capability[] = [...LEVELS.map((l) => l.id), ...OVERLAY_CAPABILITIES, ...ACTION_CAPABILITIES]

// The dock: stacks of tiles (folders). The hiking day and the base map are always there, wherever the layout puts
// them; the base map holds relief only, the hiking day nothing.
// A category: a built-in stack. Each tile has one (CATEGORY), and the built-in presets' docks are made from them.
export const CATEGORIES = ['day', 'base', 'hikes', 'sport', 'trails', 'mine', 'conditions', 'transport', 'places', 'stay'] as const
export type CategoryId = (typeof CATEGORIES)[number]
export type StackId = CategoryId
export const FIXED_STACKS = ['day', 'base'] as const

/** The actions with a switch of their own in the editor, not a tile in the dock */
export const SWITCH_ACTIONS = ['copy', 'photos'] as const satisfies readonly Capability[]
export type SwitchAction = (typeof SWITCH_ACTIONS)[number]
/** What can be a tile in the dock: everything but the switches */
export type TileCapability = Exclude<Capability, SwitchAction>

// Each tile's category: the folder it's in in the built-in presets. In the order the tiles are in their folder.
// A new layer needs one here, or the build fails.
export const CATEGORY: Record<TileCapability, CategoryId> = {
  relief: 'base',
  national: 'hikes', regional: 'hikes', local: 'hikes', handicap: 'hikes', snowshoe: 'hikes', winter: 'hikes',
  cycling: 'sport', mtb: 'sport', skating: 'sport', xcski: 'sport', sledging: 'sport',
  trails: 'trails', closures: 'trails', steep: 'trails', wildlife: 'trails', dogs: 'trails', parks: 'trails', forest: 'trails', trees: 'trails', vegetation: 'trails',
  draw: 'mine', 'my-hikes': 'mine',
  weather: 'conditions', clouds: 'conditions', fog: 'conditions', snow: 'conditions', wind: 'conditions', avalanches: 'conditions', webcams: 'conditions',
  stops: 'transport', lifts: 'transport', carsharing: 'transport', bikerental: 'transport',
  centres: 'places', skirental: 'places',
  viewpoints: 'places', water: 'places', picnic: 'places', shelters: 'places', swimming: 'places', sights: 'places', toilets: 'places',
  huts: 'stay', mountainhuts: 'stay', hotels: 'stay', guesthouses: 'stay', camping: 'stay',
}
const TILE_ORDER = Object.keys(CATEGORY) as TileCapability[]
// stack: its id (a built-in one, or f-… for a folder made in the editor); label: instead of the stack's own. A folder has
// no icon (its name heads its section in the Layers drawer); an icon kept by an older preset is dropped when read.
export type DockStack = { stack: string; label?: string; items: Capability[] }
export type DockLayout = DockStack[]

// icon: a custom preset's, from the gallery, and the sports presets' (summer and winter have their own sun and snowflake).
// baseMap: the base map (basemap/basemaps.ts) the preset starts with, until a choice is kept for it (layers/overlays.ts);
// else the default's. overlays: the ones it turns on when first chosen (a sport's routes), with those that were on
export type Preset = { id: string; name: string; capabilities: Capability[]; dock: DockLayout; custom?: true; icon?: GalleryIcon; baseMap?: string; overlays?: OverlayCapability[] }

// Each built-in stack's own name
const STACK_DEFAULTS: Record<StackId, string> = {
  day: 'Hiking day',
  base: 'Base map',
  hikes: 'Hiking Switzerland Mobility',
  trails: 'Hiking trails',
  mine: 'My Hikes',
  sport: 'Routes', // each sports preset names it after its sport
  conditions: 'Weather',
  transport: 'Getting there',
  places: 'Places',
  stay: 'Accommodation',
}
export const stackLabel = (s: DockStack) => s.label ?? STACK_DEFAULTS[s.stack as StackId] ?? 'Folder'
export const isFixed = (stack: string) => (FIXED_STACKS as readonly string[]).includes(stack)

/** A built-in preset's dock: what it holds, each tile in its category's folder, the folders in the categories' order
 *  (the hiking day and the base map always, the others when they hold something). names: a folder this preset names
 *  otherwise. */
export function categoryDock(items: TileCapability[], names: Partial<Record<CategoryId, string>> = {}): DockLayout {
  return CATEGORIES.flatMap((c) => {
    const held = TILE_ORDER.filter((i) => CATEGORY[i] === c && items.includes(i))
    return held.length || isFixed(c) ? [{ stack: c, ...(names[c] ? { label: names[c] } : {}), items: held }] : []
  })
}

const SUMMER_DOCK = categoryDock([
  'relief', 'national', 'regional', 'local', 'handicap', 'trails', 'closures', 'steep', 'wildlife', 'dogs', 'parks', 'forest', 'trees', 'vegetation', 'draw', 'my-hikes',
  'weather', 'clouds', 'fog', 'snow', 'avalanches', 'webcams', 'stops', 'lifts', 'carsharing', 'bikerental',
  'viewpoints', 'water', 'picnic', 'shelters', 'swimming', 'sights', 'toilets', 'huts', 'mountainhuts', 'hotels', 'guesthouses', 'camping',
])

const TERRAIN: TileCapability[] = ['steep', 'wildlife', 'parks', 'forest', 'trees', 'vegetation']
const WINTER_DOCK = categoryDock([
  'relief', 'snowshoe', 'winter', ...TERRAIN, 'my-hikes', 'weather', 'clouds', 'fog', 'snow', 'avalanches', 'webcams', 'stops', 'lifts',
  'viewpoints', 'shelters', 'sights', 'toilets', 'huts', 'mountainhuts', 'hotels', 'guesthouses',
], { hikes: 'Snow trails', trails: 'Terrain' })

// The other sports: each its routes, and what goes with it. No hikes: the list stays empty there.
const sportDock = (label: string, items: TileCapability[]): DockLayout =>
  categoryDock(['relief', ...TERRAIN, ...items], { sport: label, trails: 'Terrain' })
const SUMMER_SERVICES: TileCapability[] = ['weather', 'clouds', 'stops', 'lifts', 'carsharing', 'webcams']
const WINTER_SERVICES: TileCapability[] = ['weather', 'clouds', 'fog', 'snow', 'avalanches', 'stops', 'lifts', 'webcams']
const sportPreset = (id: string, name: string, icon: GalleryIcon, routes: OverlayCapability[], dock: DockLayout, baseMap?: string): Preset => ({
  id, name, icon, dock, capabilities: withDock(dock, []), overlays: routes, ...(baseMap ? { baseMap } : {}),
})
const SPORT_PRESETS: Preset[] = [
  // Cycling, mountain bike and skating in one: their three route networks in one folder, the cycling routes on at first
  sportPreset('cycling', 'Cycling', 'bike:blue', ['cycling'],
    sportDock('Routes', ['cycling', 'mtb', 'skating', ...SUMMER_SERVICES, 'mountainhuts', 'water', 'viewpoints', 'picnic', 'shelters', 'hotels', 'guesthouses', 'camping', 'bikerental', 'swimming', 'sights', 'toilets'])),
  // Cross-country skiing: the ski trails, and what goes with a ski day. The sledge runs are in no built-in preset (TODO
  // C.3); a custom preset can still have them.
  sportPreset('xcski', 'Cross-country skiing', 'tree-pine:indigo', ['xcski'],
    sportDock('Ski trails', ['xcski', 'wind', ...WINTER_SERVICES, 'centres', 'skirental', 'toilets', 'mountainhuts', 'viewpoints', 'hotels', 'guesthouses']), 'winter'),
]

/** A preset's capabilities: what its dock holds, and the actions it allows */
function withDock(dock: DockLayout, actions: Capability[]): Capability[] {
  return [...dock.flatMap((s) => s.items), ...actions]
}

// Hiking and Winter hiking keep the ids summer and winter they had before the other sports: links and what this
// browser kept (layers, the preset in use) still find them
export const BUILT_IN: Preset[] = [
  { id: 'summer', name: 'Hiking', dock: SUMMER_DOCK, capabilities: withDock(SUMMER_DOCK, ['copy', 'photos']) },
  // Drawing and copying route on the summer hiking trails, so they are off in winter
  { id: 'winter', name: 'Winter hiking', dock: WINTER_DOCK, capabilities: withDock(WINTER_DOCK, ['photos']), baseMap: 'winter' },
  ...SPORT_PRESETS,
]
export const DEFAULT_PRESET = BUILT_IN[0]

/** Every preset: the built-in ones, then the visitor's own */
export const allPresets = (custom: Preset[]) => [...BUILT_IN, ...custom]
// Presets merged into another: a link or this browser naming one still opens it
const MERGED: Record<string, string> = { mtb: 'cycling', skating: 'cycling', sledging: 'xcski' }
export const presetById = (id: string | null, presets: Preset[] = BUILT_IN) => presets.find((m) => m.id === (id && MERGED[id] ? MERGED[id] : id)) ?? null
export const isOn = (preset: Preset, capability: Capability) => preset.capabilities.includes(capability)

/** The levels and overlays chosen, with those the preset turns off dropped. Overlays that aren't capabilities (none
 *  yet) stay. When none of the chosen levels is left, the preset's usual ones: the default levels it has, else all
 *  it has. */
export function fitToPreset(preset: Preset, levels: Level[], overlays: string[]): { levels: Level[]; overlays: string[] } {
  const on = (c: string) => !CAPABILITIES.includes(c as Capability) || isOn(preset, c as Capability)
  const presetLevels = LEVELS.map((l) => l.id).filter(on)
  let kept = levels.filter(on)
  if (!kept.length && levels.length) kept = DEFAULT_LEVELS.filter(on).length ? DEFAULT_LEVELS.filter(on) : presetLevels
  return { levels: kept, overlays: overlays.filter(on) }
}

// Remembered per browser, like the layers; a link's preset=winter (or mode=winter, from before presets) wins
const KEY = 'walter.preset'

/** The preset for the season, for a browser that has none yet: Winter hiking in winter (December to February), Hiking
 *  in spring, summer and autumn */
export function seasonPreset(date: Date = new Date()): Preset {
  const month = date.getMonth() // 0: January
  return presetById(month === 11 || month <= 1 ? 'winter' : 'summer') ?? DEFAULT_PRESET
}

export function loadPreset(presets: Preset[] = BUILT_IN, date: Date = new Date()): Preset {
  try {
    return presetById(localStorage.getItem(KEY), presets) ?? seasonPreset(date)
  } catch {
    return seasonPreset(date) // storage blocked
  }
}

export function savePreset(preset: Preset): void {
  try {
    localStorage.setItem(KEY, preset.id)
  } catch {
    // storage blocked: the preset just isn't remembered
  }
}

// Editing a custom preset. Each edit returns a new preset, its capabilities worked out again from its folders (and the
// action switches), so the dock and the capabilities never disagree.

/** What a folder can hold: the levels, the overlays but relief (the base map's), Draw new hike */
export const FOLDER_ITEMS: readonly Capability[] = CAPABILITIES.filter((c) => c !== 'relief' && !(SWITCH_ACTIONS as readonly Capability[]).includes(c))

const recompute = (preset: Preset, dock: DockLayout, actions = SWITCH_ACTIONS.filter((a) => isOn(preset, a))): Preset => ({
  ...preset,
  dock,
  capabilities: withDock(dock, actions),
})
const randomId = () => Math.random().toString(36).slice(2, 10)
const NAME_MAX = 30

/** The name trimmed, or null when it's empty, too long, or another preset's (case ignored) */
export function validName(name: string, presets: Preset[], self?: string): string | null {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > NAME_MAX) return null
  return presets.some((m) => m.id !== self && m.name.toLowerCase() === trimmed.toLowerCase()) ? null : trimmed
}
/** Why a name can't be used, or null when it can */
export function nameProblem(name: string, presets: Preset[], self?: string): string | null {
  const trimmed = name.trim()
  if (!trimmed) return 'A name is needed'
  if (trimmed.length > NAME_MAX) return `At most ${NAME_MAX} characters`
  return validName(name, presets, self) ? null : 'Another preset has this name'
}

/** A new custom preset, the same as this one, named "<name> copy" (or "copy 2", …) */
export function copyPreset(preset: Preset, presets: Preset[]): Preset {
  let name = `${preset.name} copy`.slice(0, NAME_MAX)
  for (let n = 2; !validName(name, presets); n++) name = `${preset.name} copy ${n}`
  return { id: `c-${randomId()}`, name, custom: true, icon: presetIcon(preset), ...(preset.baseMap ? { baseMap: preset.baseMap } : {}), capabilities: [...preset.capabilities], dock: preset.dock.map((s) => ({ ...s, items: [...s.items] })) }
}

/** A preset's icon: its own (a custom or a sports preset's), or for summer and winter their glyph in violet (so a copy
 *  doesn't pass for the original) */
export function presetIcon(preset: Preset): GalleryIcon {
  if (preset.icon) return preset.icon
  return galleryIcon(preset.id === 'winter' ? 'snowflake' : preset.id === 'summer' ? 'sun' : 'star', 'violet')
}
export const setPresetIcon = (preset: Preset, icon: GalleryIcon): Preset => ({ ...preset, icon })

export const renamePreset = (preset: Preset, name: string): Preset => ({ ...preset, name: name.trim() })

const mapStack = (preset: Preset, stack: string, f: (s: DockStack) => DockStack) => preset.dock.map((s) => (s.stack === stack ? f(s) : s))

/** A new empty folder at the end */
export function addFolder(preset: Preset): Preset {
  return recompute(preset, [...preset.dock, { stack: `f-${randomId()}`, label: 'New folder', items: [] }])
}
export const renameFolder = (preset: Preset, stack: string, label: string): Preset => ({ ...preset, dock: mapStack(preset, stack, (s) => ({ ...s, label: label.trim() })) })
export const validFolderName = (label: string) => { const t = label.trim(); return t.length > 0 && t.length <= NAME_MAX }

/** The folder at `from` moved to `to` (indexes in the dock, clamped) */
export function moveFolder(preset: Preset, from: number, to: number): Preset {
  if (from < 0 || from >= preset.dock.length) return preset
  const dock = [...preset.dock]
  const [moved] = dock.splice(from, 1)
  dock.splice(Math.max(0, Math.min(to, dock.length)), 0, moved)
  return { ...preset, dock }
}

/** The folder gone, what it held now off. The hiking day and the base map stay. */
export function deleteFolder(preset: Preset, stack: string): Preset {
  if (isFixed(stack)) return preset
  return recompute(preset, preset.dock.filter((s) => s.stack !== stack))
}

/** The item put in a folder at `index` (the end when left out), taken out of wherever it was, so turned on.
 *  Only what a folder can hold, and never into the hiking day or the base map. */
export function moveItem(preset: Preset, item: Capability, stack: string, index?: number): Preset {
  if (!FOLDER_ITEMS.includes(item) || isFixed(stack) || !preset.dock.some((s) => s.stack === stack)) return preset
  const dock = preset.dock.map((s) => ({ ...s, items: s.items.filter((c) => c !== item) }))
  const target = dock.find((s) => s.stack === stack)!
  const at = index === undefined ? target.items.length : Math.max(0, Math.min(index, target.items.length))
  target.items.splice(at, 0, item)
  return recompute(preset, dock)
}

/** The item out of its folder: off */
export const removeItem = (preset: Preset, item: Capability): Preset =>
  recompute(preset, preset.dock.map((s) => (s.items.includes(item) ? { ...s, items: s.items.filter((c) => c !== item) } : s)))

/** Relief on or off, in the base map */
export const setRelief = (preset: Preset, on: boolean): Preset =>
  recompute(preset, mapStack(preset, 'base', (s) => ({ ...s, items: on ? ['relief'] : [] })))

/** Clone to My Hikes or the photos, on or off */
export function setAction(preset: Preset, action: SwitchAction, on: boolean): Preset {
  const actions = SWITCH_ACTIONS.filter((a) => (a === action ? on : isOn(preset, a)))
  return recompute(preset, preset.dock, actions)
}

/** What no folder holds: off in this preset */
export const offItems = (preset: Preset) => FOLDER_ITEMS.filter((c) => !preset.dock.some((s) => s.items.includes(c)))

/** Where to put an item turned on again: its category's folder, if this preset has it, else the first folder that
 *  can hold it; null when there is none */
export function suggestFolder(preset: Preset, item: Capability): string | null {
  const own = CATEGORY[item as TileCapability]
  if (own && !isFixed(own) && preset.dock.some((s) => s.stack === own)) return own
  return preset.dock.find((s) => !isFixed(s.stack))?.stack ?? null
}

/** A custom preset as read from storage, made safe: unknown capabilities dropped, each item in one folder only, the
 *  hiking day and the base map added back if missing; null when it can't be used at all. */
export function cleanPreset(raw: unknown): Preset | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<Preset>
  if (typeof r.id !== 'string' || !r.id.startsWith('c-') || typeof r.name !== 'string' || !r.name.trim() || !Array.isArray(r.dock)) return null
  const seenStacks = new Set<string>()
  const seenItems = new Set<Capability>()
  const dock: DockLayout = []
  for (const s of r.dock as unknown[]) {
    if (!s || typeof s !== 'object') continue
    const { stack, label, items } = s as Partial<DockStack>
    if (typeof stack !== 'string' || seenStacks.has(stack) || !Array.isArray(items)) continue
    seenStacks.add(stack)
    const allowed = stack === 'base' ? ['relief'] : stack === 'day' ? [] : FOLDER_ITEMS
    const kept: Capability[] = []
    for (const c of items as Capability[]) {
      if (!allowed.includes(c) || seenItems.has(c)) continue
      seenItems.add(c)
      kept.push(c)
    }
    dock.push({
      stack,
      ...(typeof label === 'string' && label.trim() ? { label: label.trim().slice(0, NAME_MAX) } : {}),
      items: kept,
    })
  }
  if (!seenStacks.has('day')) dock.unshift({ stack: 'day', items: [] })
  if (!seenStacks.has('base')) dock.splice(1, 0, { stack: 'base', items: [] })
  const actions = SWITCH_ACTIONS.filter((a) => Array.isArray(r.capabilities) && r.capabilities.includes(a))
  const icon = parseGallery(r.icon) ? (r.icon as GalleryIcon) : undefined
  const baseMap = BASE_MAPS.some((b) => b.id === r.baseMap) ? r.baseMap : undefined
  return { id: r.id, name: r.name.trim().slice(0, NAME_MAX), custom: true, ...(icon ? { icon } : {}), ...(baseMap ? { baseMap } : {}), dock, capabilities: withDock(dock, actions) }
}
