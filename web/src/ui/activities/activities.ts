// Activities: summer, winter and the other sports (built in), and the visitor's own (custom, made in the Activities dialog, kept in this browser:
// customActivities.ts). An activity is a name, the capabilities it turns on (everything else is off: not in the Layers
// drawer, not on the map, not offered in the panels), and its folders ("stacks", in `dock` for the links and what
// this browser keeps): in order, and what each holds. The hiking day's is the dock's calendar, the others are the
// Layers drawer's sections. Add a built-in activity by adding one here, with what it holds: its folders are its tiles'
// categories (CATEGORY). The activity switcher lists them all.

import type { Level } from '../../data_providers/swissmobility/api'
import { DEFAULT_LEVELS, LEVELS } from '../shared/levels'
import { type GalleryIcon } from './gallery'

// What an activity can turn on or off
export const OVERLAY_CAPABILITIES = [
  'trails', 'closures', 'snowshoeroutes', 'skiroutes', 'steep', 'wildlife', 'dogs', 'parks', 'forest', 'trees', 'vegetation', // hiking trails
  'cycling', 'mtb', 'skating', 'rideclosures', 'xcski', 'sledging', // the other sports' routes
  'weather', 'sunlight', 'clouds', 'fog', 'snow', 'freshsnow', 'wind', 'avalanches', 'stops', 'lifts', 'carsharing', 'webcams', 'huts',
  'mountainhuts', 'water', 'viewpoints', 'picnic', 'shelters', 'restaurants', // places (OpenStreetMap)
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
// them; the base map and the hiking day hold nothing.
// A category: a built-in stack. Each tile has one (CATEGORY), and the built-in activities' docks are made from them.
export const CATEGORIES = ['day', 'base', 'hikes', 'sport', 'trails', 'mine', 'conditions', 'transport', 'places', 'stay'] as const
export type CategoryId = (typeof CATEGORIES)[number]
export const FIXED_STACKS = ['day', 'base'] as const

/** The actions with a switch of their own in the editor, not a tile in the dock */
export const SWITCH_ACTIONS = ['copy', 'photos'] as const satisfies readonly Capability[]
export type SwitchAction = (typeof SWITCH_ACTIONS)[number]
/** What can be a tile in the dock: everything but the switches */
export type TileCapability = Exclude<Capability, SwitchAction>

// Each tile's category: the folder it's in in the built-in activities. In the order the tiles are in their folder.
// A new layer needs one here, or the build fails.
export const CATEGORY: Record<TileCapability, CategoryId> = {
  national: 'hikes', regional: 'hikes', local: 'hikes', handicap: 'hikes', snowshoe: 'hikes', winter: 'hikes',
  cycling: 'sport', mtb: 'sport', skating: 'sport', rideclosures: 'sport', xcski: 'sport', sledging: 'sport',
  trails: 'trails', closures: 'trails', snowshoeroutes: 'trails', skiroutes: 'trails', steep: 'trails', wildlife: 'trails', dogs: 'trails', parks: 'trails', forest: 'trails', trees: 'trails', vegetation: 'trails',
  draw: 'mine', 'my-hikes': 'mine',
  weather: 'conditions', sunlight: 'conditions', clouds: 'conditions', fog: 'conditions', snow: 'conditions', freshsnow: 'conditions', wind: 'conditions', avalanches: 'conditions', webcams: 'conditions',
  stops: 'transport', lifts: 'transport', carsharing: 'transport', bikerental: 'transport',
  centres: 'places', skirental: 'places',
  viewpoints: 'places', water: 'places', picnic: 'places', shelters: 'places', restaurants: 'places', swimming: 'places', sights: 'places', toilets: 'places',
  huts: 'stay', mountainhuts: 'stay', hotels: 'stay', guesthouses: 'stay', camping: 'stay',
}
const TILE_ORDER = Object.keys(CATEGORY) as TileCapability[]
// stack: its id (a built-in one, or f-… for a folder made in the editor); label: instead of the stack's own. A folder has
// no icon (its name heads its section in the Layers drawer); an icon kept by an older activity is dropped when read.
export type DockStack = { stack: string; label?: string; items: Capability[] }
export type DockLayout = DockStack[]

// icon: a custom activity's, from the gallery, and the sports activities' (Hiking and Winter hiking have their glyph from activityIcon, their colour from the CSS).
// baseMap: the base map (basemap/basemaps.ts) the activity starts with, until a choice is kept for it (layers/overlays.ts);
// else the default's. short: its name where there's little room (the dock on a phone), when it's long. overlays: the ones it turns on when first chosen (the webcams, a sport's routes, Winter hiking's clouds), with those that were on.
// offAtFirst: on in the others at first, not in this one
export type Activity = { id: string; name: string; short?: string; capabilities: Capability[]; dock: DockLayout; custom?: true; icon?: GalleryIcon; baseMap?: string; overlays?: OverlayCapability[]; offAtFirst?: OverlayCapability[] }

export const isFixed = (stack: string) => (FIXED_STACKS as readonly string[]).includes(stack)

/** A built-in activity's dock: what it holds, each tile in its category's folder, the folders in the categories' order
 *  (the hiking day and the base map always, the others when they hold something). names: a folder this activity names
 *  otherwise. */
export function categoryDock(items: TileCapability[], names: Partial<Record<CategoryId, string>> = {}): DockLayout {
  return CATEGORIES.flatMap((c) => {
    const held = TILE_ORDER.filter((i) => CATEGORY[i] === c && items.includes(i))
    return held.length || isFixed(c) ? [{ stack: c, ...(names[c] ? { label: names[c] } : {}), items: held }] : []
  })
}

const SUMMER_DOCK = categoryDock([
  'national', 'regional', 'local', 'handicap', 'trails', 'closures', 'steep', 'wildlife', 'dogs', 'parks', 'forest', 'trees', 'vegetation', 'draw', 'my-hikes',
  'weather', 'sunlight', 'clouds', 'fog', 'snow', 'freshsnow', 'avalanches', 'webcams', 'stops', 'lifts', 'carsharing',
  'viewpoints', 'water', 'picnic', 'shelters', 'restaurants', 'swimming', 'sights', 'toilets', 'huts', 'mountainhuts', 'hotels', 'guesthouses', 'camping',
])

// In every activity, in the folder Hiking trails. The trails themselves, and the steep slopes, only where one walks
const TERRAIN: TileCapability[] = ['parks', 'forest', 'trees', 'vegetation']
const WINTER_DOCK = categoryDock([
  'snowshoe', 'winter', 'trails', 'snowshoeroutes', 'skiroutes', 'steep', 'wildlife', ...TERRAIN, 'my-hikes', 'weather', 'sunlight', 'clouds', 'fog', 'snow', 'freshsnow', 'avalanches', 'webcams', 'stops', 'lifts', 'carsharing',
  'viewpoints', 'shelters', 'restaurants', 'sights', 'toilets', 'huts', 'mountainhuts', 'hotels', 'guesthouses',
], { hikes: 'Snow trails' })

// The other sports: each its routes, and what goes with it. No hikes: the list stays empty there.
const sportDock = (label: string, items: TileCapability[]): DockLayout =>
  categoryDock([...TERRAIN, ...items], { sport: label })
const SUMMER_SERVICES: TileCapability[] = ['weather', 'sunlight', 'clouds', 'fog', 'stops', 'lifts', 'carsharing', 'webcams']
const WINTER_SERVICES: TileCapability[] = ['weather', 'sunlight', 'clouds', 'fog', 'snow', 'freshsnow', 'avalanches', 'stops', 'lifts', 'carsharing', 'webcams']
const sportActivity = (id: string, name: string, icon: GalleryIcon, routes: OverlayCapability[], dock: DockLayout, baseMap?: string): Activity => ({
  id, name, icon, dock, capabilities: withDock(dock, []), overlays: [...routes, 'webcams'], ...(baseMap ? { baseMap } : {}),
})
const SPORT_ACTIVITIES: Activity[] = [
  // Cycling, mountain bike and skating in one: their three route networks in one folder, the cycling and mountain bike
  // routes and their closures on at first, on the aerial photos
  sportActivity('cycling', 'Cycling', 'bike:blue', ['cycling', 'mtb', 'rideclosures'],
    sportDock('Routes', ['cycling', 'mtb', 'skating', 'rideclosures', 'dogs', ...SUMMER_SERVICES, 'water', 'viewpoints', 'picnic', 'shelters', 'restaurants', 'huts', 'mountainhuts', 'hotels', 'guesthouses', 'camping', 'bikerental', 'swimming', 'sights', 'toilets']), 'aerial'),
  // Cross-country skiing: the ski trails, and what goes with a ski day. The sledge runs are in no built-in
  // activity; a custom activity can still have them.
  { ...sportActivity('xcski', 'Cross-country skiing', 'skier:turquoise', ['xcski'],
    sportDock('Ski trails', ['xcski', 'wildlife', 'wind', ...WINTER_SERVICES, 'centres', 'skirental', 'toilets', 'viewpoints', 'restaurants', 'hotels', 'guesthouses']), 'light'), short: 'XC ski' },
]

/** An activity's capabilities: what its dock holds, and the actions it allows */
function withDock(dock: DockLayout, actions: Capability[]): Capability[] {
  return [...dock.flatMap((s) => s.items), ...actions]
}

// Hiking and Winter hiking were summer and winter until 0.8.0: links with those still find them (OLD_IDS), and the
// 0.8.0 migration moved what this browser kept
export const BUILT_IN: Activity[] = [
  // Hikes and weather only at first, so the hikes stand out. Hiking starts on the aerial photos, Winter hiking on the light map
  { id: 'hiking', name: 'Hiking', dock: SUMMER_DOCK, capabilities: withDock(SUMMER_DOCK, ['copy', 'photos']), baseMap: 'aerial' },
  // Drawing and copying route on the summer hiking trails, so they are off in winter
  { id: 'winter-hiking', name: 'Winter hiking', short: 'Winter', dock: WINTER_DOCK, capabilities: withDock(WINTER_DOCK, ['photos']), baseMap: 'light', offAtFirst: ['trails'] },
  ...SPORT_ACTIVITIES,
]
export const DEFAULT_ACTIVITY = BUILT_IN[0]

/** Hiking's and Winter hiking's ids before 0.8.0 */
export const OLD_IDS: Record<string, string> = { summer: 'hiking', winter: 'winter-hiking' }
// Activities merged into another, and the old ids: a link or this browser naming one still opens it
const MERGED: Record<string, string> = { mtb: 'cycling', skating: 'cycling', sledging: 'xcski', ...OLD_IDS }
export const activityById = (id: string | null, activities: Activity[] = BUILT_IN) => activities.find((m) => m.id === (id && MERGED[id] ? MERGED[id] : id)) ?? null
export const isOn = (activity: Activity, capability: Capability) => activity.capabilities.includes(capability)

/** The levels and overlays chosen, with those the activity turns off dropped. Overlays that aren't capabilities (none
 *  yet) stay. When none of the chosen levels is left, the activity's usual ones: the default levels it has, else all
 *  it has. */
export function fitToActivity(activity: Activity, levels: Level[], overlays: string[]): { levels: Level[]; overlays: string[] } {
  const on = (c: string) => !CAPABILITIES.includes(c as Capability) || isOn(activity, c as Capability)
  const activityLevels = LEVELS.map((l) => l.id).filter(on)
  let kept = levels.filter(on)
  if (!kept.length && levels.length) kept = DEFAULT_LEVELS.filter(on).length ? DEFAULT_LEVELS.filter(on) : activityLevels
  return { levels: kept, overlays: overlays.filter(on) }
}

/** The levels to go into another activity with: those it had this visit (`before`), else those chosen in the one left.
 *  One without hikes (cross-country skiing) has none, which isn't a choice to keep: the default ones then. */
export function levelsToGoWith(from: Activity, levels: Level[], before?: Level[]): Level[] {
  return before ?? (LEVELS.some((l) => isOn(from, l.id)) ? levels : DEFAULT_LEVELS)
}

export const offAtFirst = (activity: Activity, overlay: string) => !!activity.offAtFirst?.some((o) => o === overlay)

/** The overlays to go into an activity with the first time: those on, those it turns on itself, and the `usual` ones that the
 *  activity left hasn't got, or has off at first: that they were off there isn't a choice. Without those this one has off at first */
export const overlaysToGoWith = (from: Activity, next: Activity, overlays: string[], usual: string[]): string[] =>
  [...new Set([...overlays, ...usual.filter((o) => !isOn(from, o as Capability) || offAtFirst(from, o)), ...(next.overlays ?? [])])].filter((o) => !offAtFirst(next, o))

// Remembered per browser, like the layers; a link's activity=winter-hiking (or preset= or mode=, from older links) wins
const KEY = 'walter.activity'

/** The activity for the season, for a browser that has none yet: Winter hiking in winter (December to February), Hiking
 *  in spring, summer and autumn */
export function seasonActivity(date: Date = new Date()): Activity {
  const month = date.getMonth() // 0: January
  return activityById(month === 11 || month <= 1 ? 'winter-hiking' : 'hiking') ?? DEFAULT_ACTIVITY
}

export function loadActivity(activities: Activity[] = BUILT_IN, date: Date = new Date()): Activity {
  try {
    return activityById(localStorage.getItem(KEY), activities) ?? seasonActivity(date)
  } catch {
    return seasonActivity(date) // storage blocked
  }
}

export function saveActivity(activity: Activity): void {
  try {
    localStorage.setItem(KEY, activity.id)
  } catch {
    // storage blocked: the activity just isn't remembered
  }
}

// Editing a custom activity. Each edit returns a new activity, its capabilities worked out again from its folders (and the
// action switches), so the dock and the capabilities never disagree.
