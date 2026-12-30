// The gallery's glyphs (Lucide, ISC licence, and three of Walter's own in the same style), and its icons: a white glyph on a coloured rounded square, like the
// dock's own. The ids and colours are in activities/gallery.ts.

import { Accessibility, Anchor, Apple, Baby, Backpack, Beer, Bike, Binoculars, Bird, Book, Bookmark, Bus, CableCar, Calendar, Camera, Car, Caravan, Castle, Cat, Cherry, Church, Clock, Cloud, CloudRain, CloudSun, Coffee, Compass, Crown, Dog, Droplet, Fish, Flag, Flame, Flower, Folder, Footprints, Gem, Glasses, Heart, Hotel, House, Landmark, Layers, LayoutGrid, Leaf, Lightbulb, Map, MapPin, Medal, Moon, Mountain, MountainSnow, Music, Navigation, Pizza, Plane, Rabbit, Route, Sailboat, Shell, Shield, Ship, Signpost, Smile, Snail, Snowflake, Sparkles, Sprout, Squirrel, Star, Sun, Sunrise, Sunset, Tent, TentTree, Thermometer, Timer, Tractor, TrainFront, TramFront, TreePine, Trees, Trophy, Umbrella, Users, Utensils, Waves, Wind, Wine, Zap, createLucideIcon, type LucideIcon } from 'lucide-react'
import { COLORS, parseGallery, type GlyphId } from '../activities/gallery'

// Lucide has no hiking boot, snowshoes or skier: drawn on its grid (24 px, 2 px round strokes)
const Boot = createLucideIcon('boot', [
  ['path', { d: 'M5 3h8v6.5l5 2.2a5 5 0 0 1 3 4.3v1H4c0-5 1-8 1-14z', key: 'upper' }],
  ['path', { d: 'M4 17v4h4v-1.5h3V21h10v-4', key: 'sole' }],
  ['path', { d: 'M9.5 6.5H13M9.5 10H13', key: 'laces' }],
])
const Snowshoes = createLucideIcon('snowshoes', [
  ['path', { d: 'M6.5 2C9 2 10.5 4 10.5 8c0 4-1.8 7.5-4 10-2.2-2.5-4-6-4-10 0-4 1.5-6 4-6zM6.5 18v4M2.7 7h7.6M3.5 12h6', key: 'left' }],
  ['path', { d: 'M17.5 2c2.5 0 4 2 4 6 0 4-1.8 7.5-4 10-2.2-2.5-4-6-4-10 0-4 1.5-6 4-6zM17.5 18v4M13.7 7h7.6M14.5 12h6', key: 'right' }],
])
const Skier = createLucideIcon('skier', [
  ['circle', { cx: '15', cy: '4', r: '2', key: 'head' }],
  ['path', { d: 'M12.5 8 9.5 13l4 2.5L12 21', key: 'body' }],
  ['path', { d: 'M9.5 13 5.5 19', key: 'leg' }],
  ['path', { d: 'M12.5 8l3 3.5H19M19 9v12', key: 'arm' }],
  ['path', { d: 'M2 21h19', key: 'ski' }],
])

const GLYPH_ICONS: Record<GlyphId, LucideIcon> = {
  'mountain': Mountain,
  'mountain-snow': MountainSnow,
  'tent': Tent,
  'tent-tree': TentTree,
  'tree-pine': TreePine,
  'trees': Trees,
  'leaf': Leaf,
  'flower': Flower,
  'sprout': Sprout,
  'sun': Sun,
  'sunrise': Sunrise,
  'sunset': Sunset,
  'moon': Moon,
  'snowflake': Snowflake,
  'cloud': Cloud,
  'cloud-sun': CloudSun,
  'cloud-rain': CloudRain,
  'wind': Wind,
  'umbrella': Umbrella,
  'thermometer': Thermometer,
  'waves': Waves,
  'droplet': Droplet,
  'flame': Flame,
  'boot': Boot,
  'snowshoes': Snowshoes,
  'skier': Skier,
  'footprints': Footprints,
  'backpack': Backpack,
  'binoculars': Binoculars,
  'compass': Compass,
  'map': Map,
  'map-pin': MapPin,
  'navigation': Navigation,
  'route': Route,
  'signpost': Signpost,
  'flag': Flag,
  'camera': Camera,
  'bike': Bike,
  'car': Car,
  'caravan': Caravan,
  'bus': Bus,
  'train-front': TrainFront,
  'tram-front': TramFront,
  'cable-car': CableCar,
  'ship': Ship,
  'sailboat': Sailboat,
  'anchor': Anchor,
  'plane': Plane,
  'house': House,
  'hotel': Hotel,
  'castle': Castle,
  'church': Church,
  'landmark': Landmark,
  'coffee': Coffee,
  'utensils': Utensils,
  'pizza': Pizza,
  'apple': Apple,
  'cherry': Cherry,
  'wine': Wine,
  'beer': Beer,
  'dog': Dog,
  'cat': Cat,
  'bird': Bird,
  'fish': Fish,
  'rabbit': Rabbit,
  'squirrel': Squirrel,
  'snail': Snail,
  'shell': Shell,
  'baby': Baby,
  'users': Users,
  'accessibility': Accessibility,
  'smile': Smile,
  'heart': Heart,
  'star': Star,
  'sparkles': Sparkles,
  'zap': Zap,
  'gem': Gem,
  'trophy': Trophy,
  'medal': Medal,
  'crown': Crown,
  'clock': Clock,
  'timer': Timer,
  'calendar': Calendar,
  'bookmark': Bookmark,
  'folder': Folder,
  'layers': Layers,
  'layout-grid': LayoutGrid,
  'book': Book,
  'music': Music,
  'lightbulb': Lightbulb,
  'shield': Shield,
  'glasses': Glasses,
  'tractor': Tractor,
}

/** A gallery icon ("glyph:colour") as a dock icon */
export function GalleryIconView({ icon }: { icon: string }) {
  const parsed = parseGallery(icon)
  if (!parsed) return null
  const Glyph = GLYPH_ICONS[parsed.glyph]
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={COLORS[parsed.color]} />
      <Glyph x={6} y={6} size={20} color="#fff" strokeWidth={2.2} absoluteStrokeWidth />
    </svg>
  )
}

/** Just the glyph, in the current colour (on a round activity button) */
export function GlyphView({ glyph, size = 22 }: { glyph: GlyphId; size?: number }) {
  const Glyph = GLYPH_ICONS[glyph]
  return <Glyph size={size} strokeWidth={2} aria-hidden="true" />
}
