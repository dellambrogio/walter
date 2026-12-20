// The gallery's glyphs (Lucide, ISC licence), and its icons: a white glyph on a coloured rounded square, like the
// dock's own. The ids and colours are in activities/gallery.ts.

import { Accessibility, Anchor, Apple, Baby, Backpack, Beer, Bike, Binoculars, Bird, Book, Bookmark, Bus, CableCar, Calendar, Camera, Car, Caravan, Castle, Cat, Cherry, Church, Clock, Cloud, CloudRain, CloudSun, Coffee, Compass, Crown, Dog, Droplet, Fish, Flag, Flame, Flower, Folder, Footprints, Gem, Glasses, Heart, Hotel, House, Landmark, Layers, LayoutGrid, Leaf, Lightbulb, Map, MapPin, Medal, Moon, Mountain, MountainSnow, Music, Navigation, Pizza, Plane, Rabbit, Route, Sailboat, Shell, Shield, Ship, Signpost, Smile, Snail, Snowflake, Sparkles, Sprout, Squirrel, Star, Sun, Sunrise, Sunset, Tent, TentTree, Thermometer, Timer, Tractor, TrainFront, TramFront, TreePine, Trees, Trophy, Umbrella, Users, Utensils, Waves, Wind, Wine, Zap, type LucideIcon } from 'lucide-react'
import { COLORS, parseGallery, type GlyphId } from '../activities/gallery'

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
