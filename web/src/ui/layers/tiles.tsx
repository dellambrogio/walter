// What each tile in the dock is called and looks like; the Activities editor lists them the same way.

import type { ReactNode } from 'react'
import { CENTRE_COLOR, SKIER } from '../../layers/centres'
import { PLACES } from '../../layers/places'
import type { Capability, OverlayCapability } from '../activities/activities'
import { LEVELS } from '../shared/levels'
import { GalleryIconView } from './gallery'
import { BusIcon, CarIcon, ClosureIcon, DrawIcon, FogIcon, AvalancheIcon, SnowIcon, FreshSnowIcon, GlyphIcon, HutIcon, LiftIcon, PinIcon, SlopeIcon, SunIcon, TrailIcon, WebcamIcon, WildlifeIcon, LevelLine } from './icons'

export type Tile = { label: string; icon: ReactNode }

// The overlays' tiles, in whichever stack the activity's layout puts them
export const OVERLAY_TILES: Record<OverlayCapability, Tile> = {
  trails: { label: 'Trails', icon: <TrailIcon /> },
  closures: { label: 'Closures & detours', icon: <ClosureIcon /> },
  snowshoeroutes: { label: 'Snowshoe tours (swisstopo)', icon: <GalleryIconView icon="snowshoes:turquoise" /> },
  skiroutes: { label: 'Ski tours (swisstopo)', icon: <GalleryIconView icon="skier:blue" /> },
  steep: { label: 'Slopes over 30°', icon: <SlopeIcon /> },
  wildlife: { label: 'Wildlife areas', icon: <WildlifeIcon /> },
  dogs: { label: 'Guardian dogs', icon: <GalleryIconView icon="dog:amber" /> },
  parks: { label: 'Swiss Parks', icon: <GalleryIconView icon="trees:green" /> },
  forest: { label: 'Forest', icon: <GalleryIconView icon="tree-pine:green" /> },
  trees: { label: 'Tree types', icon: <GalleryIconView icon="leaf:green" /> },
  vegetation: { label: 'Vegetation height', icon: <GalleryIconView icon="sprout:green" /> },
  cycling: { label: 'Cycling routes', icon: <GalleryIconView icon="bike:blue" /> },
  mtb: { label: 'Mountain bike routes', icon: <GalleryIconView icon="bike:green" /> },
  skating: { label: 'Skating routes', icon: <GalleryIconView icon="wind:orange" /> },
  rideclosures: { label: 'Closures', icon: <ClosureIcon /> },
  xcski: { label: 'Ski trails', icon: <GalleryIconView icon="tree-pine:turquoise" /> },
  sledging: { label: 'Sledge runs', icon: <GalleryIconView icon="mountain-snow:brown" /> },
  weather: { label: 'Weather', icon: <SunIcon /> },
  sunlight: { label: 'Sunlight', icon: <GalleryIconView icon="sun:amber" /> },
  clouds: { label: 'Clouds', icon: <GalleryIconView icon="cloud-rain:blue" /> },
  fog: { label: 'Fog', icon: <FogIcon /> },
  snow: { label: 'Snow depth', icon: <SnowIcon /> },
  freshsnow: { label: 'Fresh snow', icon: <FreshSnowIcon /> },
  wind: { label: 'Wind', icon: <GalleryIconView icon="wind:blue" /> },
  centres: { label: 'Cross-country centres', icon: <GlyphIcon color={CENTRE_COLOR} glyph={SKIER} /> },
  avalanches: { label: 'Avalanches', icon: <AvalancheIcon /> },
  stops: { label: 'Public transport', icon: <BusIcon /> },
  lifts: { label: 'Lifts', icon: <LiftIcon /> },
  carsharing: { label: 'Car sharing', icon: <CarIcon /> },
  webcams: { label: 'Webcams', icon: <WebcamIcon /> },
  huts: { label: 'SAC huts', icon: <HutIcon /> },
  'my-hikes': { label: 'Show my hikes', icon: <PinIcon /> },
  ...Object.fromEntries(PLACES.map((p) => [p.id, { label: p.label, icon: <GlyphIcon color={p.color} glyph={p.glyph} /> }])),
} as Record<OverlayCapability, Tile>
export const isOverlay = (c: Capability): c is OverlayCapability => c in OVERLAY_TILES

/** What a folder item is called and looks like, as in its dock tile */
export function itemTile(c: Capability): Tile {
  const level = LEVELS.find((l) => l.id === c)
  if (level) return { label: level.label, icon: <LevelLine color={level.color} dashed={level.dashed} /> }
  if (c === 'draw') return { label: 'Draw new hike', icon: <DrawIcon /> }
  if (isOverlay(c)) return OVERLAY_TILES[c]
  return { label: c, icon: null }
}
