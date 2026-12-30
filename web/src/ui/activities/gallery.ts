// The icon gallery for your own activities and folders: a glyph (from Lucide, or Walter's own: the boot, the snowshoes and the skier, drawn by dock/gallery.tsx) in white on one
// of a few colours, kept as "glyph:colour" (e.g. "mountain-snow:teal"). Only ids here: activities.ts checks stored icons
// against them without loading any icons.

export const GLYPHS = [
  // outdoors
  'mountain', 'mountain-snow', 'tent', 'tent-tree', 'tree-pine', 'trees', 'leaf', 'flower', 'sprout',
  // sky and weather
  'sun', 'sunrise', 'sunset', 'moon', 'snowflake', 'cloud', 'cloud-sun', 'cloud-rain', 'wind', 'umbrella', 'thermometer',
  'waves', 'droplet', 'flame',
  // hiking
  'boot', 'snowshoes', 'skier', 'footprints', 'backpack', 'binoculars', 'compass', 'map', 'map-pin', 'navigation', 'route', 'signpost', 'flag', 'camera',
  // getting there
  'bike', 'car', 'caravan', 'bus', 'train-front', 'tram-front', 'cable-car', 'ship', 'sailboat', 'anchor', 'plane',
  // places
  'house', 'hotel', 'castle', 'church', 'landmark',
  // food and drink
  'coffee', 'utensils', 'pizza', 'apple', 'cherry', 'wine', 'beer',
  // animals
  'dog', 'cat', 'bird', 'fish', 'rabbit', 'squirrel', 'snail', 'shell',
  // people
  'baby', 'users', 'accessibility', 'smile',
  // anything else
  'heart', 'star', 'sparkles', 'zap', 'gem', 'trophy', 'medal', 'crown', 'clock', 'timer', 'calendar', 'bookmark',
  'folder', 'layers', 'layout-grid', 'book', 'music', 'lightbulb', 'shield', 'glasses', 'tractor',
] as const
export type GlyphId = (typeof GLYPHS)[number]

// Strong enough for a white glyph on top (contrast ≥ 3:1)
export const COLORS = {
  red: '#d64541',
  orange: '#d9731f',
  amber: '#b88700',
  green: '#3d8a5a',
  teal: '#0f8a8e',
  turquoise: '#0a9d95', // the cross-country ski trails' colour (layers/sports.ts)
  blue: '#2f7fd0',
  indigo: '#4f5bd5',
  violet: '#8a5cc2',
  pink: '#d6456b',
  brown: '#9a4e22',
  slate: '#5b6b7a',
} as const
export type ColorId = keyof typeof COLORS
export const COLOR_IDS = Object.keys(COLORS) as ColorId[]

export type GalleryIcon = `${GlyphId}:${ColorId}`

export function parseGallery(icon: unknown): { glyph: GlyphId; color: ColorId } | null {
  if (typeof icon !== 'string') return null
  const [glyph, color, extra] = icon.split(':')
  if (extra !== undefined || !(GLYPHS as readonly string[]).includes(glyph) || !(color in COLORS)) return null
  return { glyph: glyph as GlyphId, color: color as ColorId }
}
export const isGallery = (icon: unknown): icon is GalleryIcon => parseGallery(icon) !== null
export const galleryIcon = (glyph: GlyphId, color: ColorId): GalleryIcon => `${glyph}:${color}`
/** "mountain-snow" → "Mountain snow" */
export const glyphName = (glyph: GlyphId) => glyph[0].toUpperCase() + glyph.slice(1).replace(/-/g, ' ')
