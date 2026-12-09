// Modes: summer, winter and the other sports (built in), and the visitor's own (custom, made in the Modes dialog, kept in this browser:
// customModes.ts). A mode is a name, the capabilities it turns on (everything else is off: not in the dock, not on
// the map, not offered in the panels), and the layout of the dock: its folders ("stacks"), in order, and what each
// holds. Add a built-in mode by adding one here, with what it holds: its folders are its tiles' categories (CATEGORY).
// The dock's mode switcher lists them all.

import type { Level } from '../../data_providers/swissmobility/api'
import { DEFAULT_LEVELS, LEVELS } from '../shared/levels'
import { isGallery, parseGallery, galleryIcon, type ColorId, type GalleryIcon, type GlyphId } from './gallery'
import { BASE_MAPS } from '../../basemap/basemaps'

// What a mode can turn on or off
export const OVERLAY_CAPABILITIES = [
  'relief', // in the base map stack
  'trails', 'closures', 'steep', 'wildlife', 'dogs', 'parks', 'forest', 'trees', 'vegetation', // hiking trails
  'cycling', 'mtb', 'skating', 'xcski', 'sledging', // the other sports' routes
  'weather', 'fog', 'snow', 'wind', 'avalanches', 'stops', 'lifts', 'carsharing', 'webcams', 'huts',
  'mountainhuts', 'water', 'viewpoints', 'picnic', 'shelters', // places (OpenStreetMap)
  'hotels', 'guesthouses', 'camping', 'bikerental', 'skirental', 'centres', 'swimming', 'sights',
  'my-hikes', // the saved hikes on the map, and the My Hikes panel
] as const
export const ACTION_CAPABILITIES = [
  'draw', // Draw new hike, in the My Hikes stack
  'look-at', // Look at: the view from a point, with the peaks' names, in the Weather & views stack
  'copy', // Clone to My Hikes, in the stage panel's toolbar
  'photos', // the selected stage's photos
] as const
export type OverlayCapability = (typeof OVERLAY_CAPABILITIES)[number]
export type Capability = Level | OverlayCapability | (typeof ACTION_CAPABILITIES)[number]
export const CAPABILITIES: readonly Capability[] = [...LEVELS.map((l) => l.id), ...OVERLAY_CAPABILITIES, ...ACTION_CAPABILITIES]

// The dock: stacks of tiles (folders). The hiking day and the base map are always there, wherever the layout puts
// them; the base map holds relief only, the hiking day nothing.
// A category: a built-in stack. Each tile has one (CATEGORY), and the built-in modes' docks are made from them.
export const CATEGORIES = ['day', 'base', 'hikes', 'sport', 'trails', 'mine', 'conditions', 'transport', 'places', 'stay'] as const
export type CategoryId = (typeof CATEGORIES)[number]
export type StackId = CategoryId
export const FIXED_STACKS = ['day', 'base'] as const

/** The actions with a switch of their own in the editor, not a tile in the dock */
export const SWITCH_ACTIONS = ['copy', 'photos'] as const satisfies readonly Capability[]
export type SwitchAction = (typeof SWITCH_ACTIONS)[number]
/** What can be a tile in the dock: everything but the switches */
export type TileCapability = Exclude<Capability, SwitchAction>

// Each tile's category: the folder it's in in the built-in modes. In the order the tiles are in their folder.
// A new layer needs one here, or the build fails.
export const CATEGORY: Record<TileCapability, CategoryId> = {
  relief: 'base',
  national: 'hikes', regional: 'hikes', local: 'hikes', handicap: 'hikes', snowshoe: 'hikes', winter: 'hikes',
  cycling: 'sport', mtb: 'sport', skating: 'sport', xcski: 'sport', sledging: 'sport',
  trails: 'trails', closures: 'trails', steep: 'trails', wildlife: 'trails', dogs: 'trails', parks: 'trails', forest: 'trails', trees: 'trails', vegetation: 'trails',
  draw: 'mine', 'my-hikes': 'mine',
  weather: 'conditions', fog: 'conditions', snow: 'conditions', wind: 'conditions', avalanches: 'conditions', webcams: 'conditions', 'look-at': 'conditions',
  stops: 'transport', lifts: 'transport', carsharing: 'transport', bikerental: 'transport',
  centres: 'places', skirental: 'places',
  viewpoints: 'places', water: 'places', picnic: 'places', shelters: 'places', swimming: 'places', sights: 'places',
  huts: 'stay', mountainhuts: 'stay', hotels: 'stay', guesthouses: 'stay', camping: 'stay',
}
const TILE_ORDER = Object.keys(CATEGORY) as TileCapability[]
// A folder's icon: one of the dock's own, or one from the gallery (gallery.ts)
export const DOCK_ICONS = ['day', 'base', 'hikes', 'trails', 'mine', 'services', 'places'] as const
export type FolderIcon = (typeof DOCK_ICONS)[number] | GalleryIcon
export const isFolderIcon = (icon: unknown): icon is FolderIcon => (DOCK_ICONS as readonly unknown[]).includes(icon) || isGallery(icon)
const NEW_FOLDER_ICON: GalleryIcon = 'folder:slate'
// The gallery glyph nearest each dock icon: what a colour turns it into (the dock's own are pictures, not tintable)
const DOCK_GLYPHS: Record<(typeof DOCK_ICONS)[number], GlyphId> = {
  day: 'calendar', base: 'map', hikes: 'footprints', trails: 'signpost', mine: 'route', services: 'layout-grid', places: 'map-pin',
}
/** The icon in another colour: a gallery glyph keeps its glyph, a dock icon becomes its nearest glyph */
export function recolour(icon: FolderIcon, color: ColorId): GalleryIcon {
  const glyph = parseGallery(icon)?.glyph ?? DOCK_GLYPHS[icon as (typeof DOCK_ICONS)[number]] ?? 'folder'
  return galleryIcon(glyph, color)
}
// The first custom modes' folder icons, before the gallery
const OLD_ICONS: Record<string, GalleryIcon> = { folder: NEW_FOLDER_ICON, star: 'star:amber', heart: 'heart:pink', flag: 'flag:green' }
// stack: its id (a built-in one, or f-… for a folder made in the editor); label and icon: instead of the stack's own
export type DockStack = { stack: string; label?: string; icon?: FolderIcon; items: Capability[] }
export type DockLayout = DockStack[]

// icon: a custom mode's, from the gallery, and the sports modes' (summer and winter have their own sun and snowflake).
// baseMap: the base map (basemap/basemaps.ts) the mode starts with, until a choice is kept for it (layers/overlays.ts);
// else the default's. overlays: the ones it turns on when first chosen (a sport's routes), with those that were on
export type Mode = { id: string; name: string; capabilities: Capability[]; dock: DockLayout; custom?: true; icon?: GalleryIcon; baseMap?: string; overlays?: OverlayCapability[] }

// Each built-in stack's own name and icon
const STACK_DEFAULTS: Record<StackId, { label: string; icon: FolderIcon }> = {
  day: { label: 'Hiking day', icon: 'day' },
  base: { label: 'Base map', icon: 'base' },
  hikes: { label: 'Hiking Switzerland Mobility', icon: 'hikes' },
  trails: { label: 'Hiking trails', icon: 'trails' },
  mine: { label: 'My Hikes', icon: 'mine' },
  sport: { label: 'Routes', icon: 'route:blue' }, // each sports mode names it after its sport
  conditions: { label: 'Weather & views', icon: 'cloud-sun:blue' },
  transport: { label: 'Getting there', icon: 'train-front:red' },
  places: { label: 'Places', icon: 'places' },
  stay: { label: 'Accommodation', icon: 'hotel:pink' },
}
const builtInStack = (id: string): { label: string; icon: FolderIcon } | undefined => STACK_DEFAULTS[id as StackId]
export const stackLabel = (s: DockStack) => s.label ?? builtInStack(s.stack)?.label ?? 'Folder'
export const stackIcon = (s: DockStack): FolderIcon => s.icon ?? builtInStack(s.stack)?.icon ?? NEW_FOLDER_ICON
export const isFixed = (stack: string) => (FIXED_STACKS as readonly string[]).includes(stack)

/** A built-in mode's dock: what it holds, each tile in its category's folder, the folders in the categories' order
 *  (the hiking day and the base map always, the others when they hold something). names: a folder this mode names
 *  (or pictures) otherwise. */
export function categoryDock(items: TileCapability[], names: Partial<Record<CategoryId, { label?: string; icon?: FolderIcon }>> = {}): DockLayout {
  return CATEGORIES.flatMap((c) => {
    const held = TILE_ORDER.filter((i) => CATEGORY[i] === c && items.includes(i))
    return held.length || isFixed(c) ? [{ stack: c, ...names[c], items: held }] : []
  })
}

const SUMMER_DOCK = categoryDock([
  'relief', 'national', 'regional', 'local', 'handicap', 'trails', 'closures', 'steep', 'wildlife', 'dogs', 'parks', 'forest', 'trees', 'vegetation', 'draw', 'my-hikes',
  'weather', 'fog', 'snow', 'webcams', 'look-at', 'stops', 'lifts', 'carsharing', 'bikerental',
  'viewpoints', 'water', 'picnic', 'shelters', 'swimming', 'sights', 'huts', 'mountainhuts', 'hotels', 'guesthouses', 'camping',
])

const TERRAIN: TileCapability[] = ['steep', 'wildlife', 'parks', 'forest', 'trees', 'vegetation']
const WINTER_DOCK = categoryDock([
  'relief', 'snowshoe', 'winter', ...TERRAIN, 'my-hikes', 'weather', 'fog', 'snow', 'avalanches', 'webcams', 'look-at', 'stops', 'lifts',
  'viewpoints', 'shelters', 'sights', 'huts', 'mountainhuts', 'hotels', 'guesthouses',
], { hikes: { label: 'Snow trails' }, trails: { label: 'Terrain' } })

// The other sports: each its routes, and what goes with it. No hikes: the list stays empty there.
const sportDock = (label: string, icon: GalleryIcon, items: TileCapability[]): DockLayout =>
  categoryDock(['relief', ...TERRAIN, ...items], { sport: { label, icon }, trails: { label: 'Terrain' } })
const SUMMER_SERVICES: TileCapability[] = ['weather', 'stops', 'lifts', 'carsharing', 'webcams']
const WINTER_SERVICES: TileCapability[] = ['weather', 'fog', 'snow', 'avalanches', 'stops', 'lifts', 'webcams']
const sportMode = (id: string, name: string, icon: GalleryIcon, routes: OverlayCapability[], dock: DockLayout, baseMap?: string): Mode => ({
  id, name, icon, dock, capabilities: withDock(dock, []), overlays: routes, ...(baseMap ? { baseMap } : {}),
})
const SPORT_MODES: Mode[] = [
  // Cycling, mountain bike and skating in one: their three route networks in one folder, the cycling routes on at first
  sportMode('cycling', 'Cycling', 'bike:blue', ['cycling'],
    sportDock('Routes', 'bike:blue', ['cycling', 'mtb', 'skating', ...SUMMER_SERVICES, 'mountainhuts', 'water', 'viewpoints', 'picnic', 'shelters', 'hotels', 'guesthouses', 'camping', 'bikerental', 'swimming', 'sights'])),
  // Cross-country skiing: the ski trails, and what goes with a ski day. The sledge runs are in no built-in mode (TODO
  // C.3); a custom mode can still have them.
  sportMode('xcski', 'Cross-country skiing', 'tree-pine:indigo', ['xcski'],
    sportDock('Ski trails', 'tree-pine:indigo', ['xcski', 'wind', ...WINTER_SERVICES, 'centres', 'skirental', 'mountainhuts', 'viewpoints', 'hotels', 'guesthouses']), 'winter'),
]

/** A mode's capabilities: what its dock holds, and the actions it allows */
function withDock(dock: DockLayout, actions: Capability[]): Capability[] {
  return [...dock.flatMap((s) => s.items), ...actions]
}

// Hiking and Winter hiking keep the ids summer and winter they had before the other sports: links and what this
// browser kept (layers, the mode in use) still find them
export const BUILT_IN: Mode[] = [
  { id: 'summer', name: 'Hiking', dock: SUMMER_DOCK, capabilities: withDock(SUMMER_DOCK, ['copy', 'photos']) },
  // Drawing and copying route on the summer hiking trails, so they are off in winter
  { id: 'winter', name: 'Winter hiking', dock: WINTER_DOCK, capabilities: withDock(WINTER_DOCK, ['photos']), baseMap: 'winter' },
  ...SPORT_MODES,
]
export const DEFAULT_MODE = BUILT_IN[0]

/** Every mode: the built-in ones, then the visitor's own */
export const allModes = (custom: Mode[]) => [...BUILT_IN, ...custom]
// Modes merged into another: a link or this browser naming one still opens it
const MERGED: Record<string, string> = { mtb: 'cycling', skating: 'cycling', sledging: 'xcski' }
export const modeById = (id: string | null, modes: Mode[] = BUILT_IN) => modes.find((m) => m.id === (id && MERGED[id] ? MERGED[id] : id)) ?? null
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

export function loadMode(modes: Mode[] = BUILT_IN): Mode {
  try {
    return modeById(localStorage.getItem(KEY), modes) ?? DEFAULT_MODE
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

// Editing a custom mode. Each edit returns a new mode, its capabilities worked out again from its folders (and the
// action switches), so the dock and the capabilities never disagree.

/** What a folder can hold: the levels, the overlays but relief (the base map's), Draw new hike, Look at */
export const FOLDER_ITEMS: readonly Capability[] = CAPABILITIES.filter((c) => c !== 'relief' && !(SWITCH_ACTIONS as readonly Capability[]).includes(c))

const recompute = (mode: Mode, dock: DockLayout, actions = SWITCH_ACTIONS.filter((a) => isOn(mode, a))): Mode => ({
  ...mode,
  dock,
  capabilities: withDock(dock, actions),
})
const randomId = () => Math.random().toString(36).slice(2, 10)
const NAME_MAX = 30

/** The name trimmed, or null when it's empty, too long, or another mode's (case ignored) */
export function validName(name: string, modes: Mode[], self?: string): string | null {
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > NAME_MAX) return null
  return modes.some((m) => m.id !== self && m.name.toLowerCase() === trimmed.toLowerCase()) ? null : trimmed
}
/** Why a name can't be used, or null when it can */
export function nameProblem(name: string, modes: Mode[], self?: string): string | null {
  const trimmed = name.trim()
  if (!trimmed) return 'A name is needed'
  if (trimmed.length > NAME_MAX) return `At most ${NAME_MAX} characters`
  return validName(name, modes, self) ? null : 'Another mode has this name'
}

/** A new custom mode, the same as this one, named "<name> copy" (or "copy 2", …) */
export function copyMode(mode: Mode, modes: Mode[]): Mode {
  let name = `${mode.name} copy`.slice(0, NAME_MAX)
  for (let n = 2; !validName(name, modes); n++) name = `${mode.name} copy ${n}`
  return { id: `c-${randomId()}`, name, custom: true, icon: modeIcon(mode), ...(mode.baseMap ? { baseMap: mode.baseMap } : {}), capabilities: [...mode.capabilities], dock: mode.dock.map((s) => ({ ...s, items: [...s.items] })) }
}

/** A mode's icon: its own (a custom or a sports mode's), or for summer and winter their glyph in violet (so a copy
 *  doesn't pass for the original) */
export function modeIcon(mode: Mode): GalleryIcon {
  if (mode.icon) return mode.icon
  return galleryIcon(mode.id === 'winter' ? 'snowflake' : mode.id === 'summer' ? 'sun' : 'star', 'violet')
}
export const setModeIcon = (mode: Mode, icon: GalleryIcon): Mode => ({ ...mode, icon })

export const renameMode = (mode: Mode, name: string): Mode => ({ ...mode, name: name.trim() })

const mapStack = (mode: Mode, stack: string, f: (s: DockStack) => DockStack) => mode.dock.map((s) => (s.stack === stack ? f(s) : s))

/** A new empty folder at the end */
export function addFolder(mode: Mode): Mode {
  return recompute(mode, [...mode.dock, { stack: `f-${randomId()}`, label: 'New folder', icon: NEW_FOLDER_ICON, items: [] }])
}
export const renameFolder = (mode: Mode, stack: string, label: string): Mode => ({ ...mode, dock: mapStack(mode, stack, (s) => ({ ...s, label: label.trim() })) })
export const setFolderIcon = (mode: Mode, stack: string, icon: FolderIcon): Mode => ({ ...mode, dock: mapStack(mode, stack, (s) => ({ ...s, icon })) })
export const validFolderName = (label: string) => { const t = label.trim(); return t.length > 0 && t.length <= NAME_MAX }

/** The folder at `from` moved to `to` (indexes in the dock, clamped) */
export function moveFolder(mode: Mode, from: number, to: number): Mode {
  if (from < 0 || from >= mode.dock.length) return mode
  const dock = [...mode.dock]
  const [moved] = dock.splice(from, 1)
  dock.splice(Math.max(0, Math.min(to, dock.length)), 0, moved)
  return { ...mode, dock }
}

/** The folder gone, what it held now off. The hiking day and the base map stay. */
export function deleteFolder(mode: Mode, stack: string): Mode {
  if (isFixed(stack)) return mode
  return recompute(mode, mode.dock.filter((s) => s.stack !== stack))
}

/** The item put in a folder at `index` (the end when left out), taken out of wherever it was, so turned on.
 *  Only what a folder can hold, and never into the hiking day or the base map. */
export function moveItem(mode: Mode, item: Capability, stack: string, index?: number): Mode {
  if (!FOLDER_ITEMS.includes(item) || isFixed(stack) || !mode.dock.some((s) => s.stack === stack)) return mode
  const dock = mode.dock.map((s) => ({ ...s, items: s.items.filter((c) => c !== item) }))
  const target = dock.find((s) => s.stack === stack)!
  const at = index === undefined ? target.items.length : Math.max(0, Math.min(index, target.items.length))
  target.items.splice(at, 0, item)
  return recompute(mode, dock)
}

/** The item out of its folder: off */
export const removeItem = (mode: Mode, item: Capability): Mode =>
  recompute(mode, mode.dock.map((s) => (s.items.includes(item) ? { ...s, items: s.items.filter((c) => c !== item) } : s)))

/** Relief on or off, in the base map */
export const setRelief = (mode: Mode, on: boolean): Mode =>
  recompute(mode, mapStack(mode, 'base', (s) => ({ ...s, items: on ? ['relief'] : [] })))

/** Clone to My Hikes or the photos, on or off */
export function setAction(mode: Mode, action: SwitchAction, on: boolean): Mode {
  const actions = SWITCH_ACTIONS.filter((a) => (a === action ? on : isOn(mode, a)))
  return recompute(mode, mode.dock, actions)
}

/** What no folder holds: off in this mode */
export const offItems = (mode: Mode) => FOLDER_ITEMS.filter((c) => !mode.dock.some((s) => s.items.includes(c)))

/** Where to put an item turned on again: its category's folder, if this mode has it, else the first folder that
 *  can hold it; null when there is none */
export function suggestFolder(mode: Mode, item: Capability): string | null {
  const own = CATEGORY[item as TileCapability]
  if (own && !isFixed(own) && mode.dock.some((s) => s.stack === own)) return own
  return mode.dock.find((s) => !isFixed(s.stack))?.stack ?? null
}

/** A custom mode as read from storage, made safe: unknown capabilities dropped, each item in one folder only, the
 *  hiking day and the base map added back if missing; null when it can't be used at all. */
export function cleanMode(raw: unknown): Mode | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<Mode>
  if (typeof r.id !== 'string' || !r.id.startsWith('c-') || typeof r.name !== 'string' || !r.name.trim() || !Array.isArray(r.dock)) return null
  const seenStacks = new Set<string>()
  const seenItems = new Set<Capability>()
  const dock: DockLayout = []
  for (const s of r.dock as unknown[]) {
    if (!s || typeof s !== 'object') continue
    const { stack, label, icon, items } = s as Partial<DockStack>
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
      ...(isFolderIcon(icon) ? { icon } : typeof icon === 'string' && OLD_ICONS[icon] ? { icon: OLD_ICONS[icon] } : {}),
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
