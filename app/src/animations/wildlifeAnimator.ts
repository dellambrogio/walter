// Animates Swiss alpine wildlife inside FOEN wildlife areas (deer, ibex, chamois, marmots) and white herd guardian
// dogs inside FOEN guardian-dog alps, only when each layer is enabled, zoomed in (>= DOT_ZOOM), and Animate map is on
// with their own switch (Layers → Animation).
// Drawn on the canvas over the map (mapCanvas.ts), so the map doesn't draw itself again at their every step.

import type * as maplibregl from 'maplibre-gl'
import { fetchDogAreas, fetchWildlifeAreas, type WildlifeArea } from '../data_providers/geoadmin/api'
import type { BBox } from '../data_providers/swisstopo/types'
import { alive } from '../layers/common'
import { animates, onAnimationChange, type Animated } from '../storage/store'
import { isPhone } from '../ui/shared/platform'
import { mapCanvas } from './mapCanvas'
import { DOT_ZOOM } from './tripVehicles'
import {
  DOG_SPECIES,
  WILDLIFE_SPECIES,
  seedAnimals,
  shownAnimals,
  stepAnimals,
  type AnimalIcon,
  type AnimalKind,
  type WildlifeAnimal,
} from './wildlifeAnimals'
import { WILDLIFE_PIXEL_RATIO, WILDLIFE_SPRITES } from './wildlifeSprites'

const MIN_FETCH_ZOOM = DOT_ZOOM
const FETCH_DEBOUNCE_MS = 350
// Animals walk slowly (1.8–3.8 m/s ≈ 0.25 px/s at z13): 5 fps desktop / ~3 fps phone keeps CPU minimal
const DESKTOP_FRAME_MS = 200
const PHONE_FRAME_MS = 330
const SPRITE_SIZE = 1.75
/** How high over the ground an animal is looked for: its feet alone would hide behind every bump */
const STANDS_M = 25
const frameMs = () => (isPhone() ? PHONE_FRAME_MS : DESKTOP_FRAME_MS)
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

type AreaEntry = { area: WildlifeArea; animals: WildlifeAnimal[] }

type AreaConfig = {
  kind: Animated
  species: readonly AnimalKind[]
  maxPerArea: number
  fetch: (bounds: BBox, size: [number, number], signal?: AbortSignal) => Promise<WildlifeArea[]>
}

type AreaAnimator = {
  config: AreaConfig
  enabled: boolean
  areas: Map<number, AreaEntry>
  animals: WildlifeAnimal[]
  dirty: boolean
  raf: number
  lastTs: number
  lastPush: number
  fetchTimer: number
  abort: AbortController | null
  moving: boolean
  onVisibility: () => void
}

const canRun = (anim: AreaAnimator) => anim.enabled && animates(anim.config.kind) && !reducedMotion()

function viewportBounds(map: maplibregl.Map): BBox {
  const b = map.getBounds()
  return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]
}

function paddedBounds(map: maplibregl.Map): BBox {
  const b = map.getBounds()
  const padLon = (b.getEast() - b.getWest()) * 0.1
  const padLat = (b.getNorth() - b.getSouth()) * 0.1
  return [b.getWest() - padLon, b.getSouth() - padLat, b.getEast() + padLon, b.getNorth() + padLat]
}

function rebuildAnimals(anim: AreaAnimator) {
  const out: WildlifeAnimal[] = []
  for (const entry of anim.areas.values()) {
    for (const a of entry.animals) out.push(a)
  }
  anim.animals = out
}

function stopLoop(anim: AreaAnimator) {
  if (anim.raf) cancelAnimationFrame(anim.raf)
  anim.raf = 0
  anim.lastTs = 0
}

function cancelFetch(anim: AreaAnimator) {
  if (anim.fetchTimer) clearTimeout(anim.fetchTimer)
  anim.fetchTimer = 0
  anim.abort?.abort()
  anim.abort = null
}

const sprites = new Map<AnimalIcon, HTMLCanvasElement>()
/** A sprite as a picture to draw, made the first time it's needed */
function spriteOf(icon: AnimalIcon): HTMLCanvasElement {
  let made = sprites.get(icon)
  if (!made) {
    const data = WILDLIFE_SPRITES[icon]()
    made = document.createElement('canvas')
    made.width = data.width
    made.height = data.height
    made.getContext('2d')?.putImageData(data, 0, 0)
    sprites.set(icon, made)
  }
  return made
}

function scheduleFetch(map: maplibregl.Map, anim: AreaAnimator) {
  cancelFetch(anim)
  if (!canRun(anim) || map.getZoom() < MIN_FETCH_ZOOM || !alive(map)) return
  anim.fetchTimer = window.setTimeout(() => {
    anim.fetchTimer = 0
    if (!canRun(anim) || !alive(map) || map.getZoom() < MIN_FETCH_ZOOM) return
    const controller = new AbortController()
    anim.abort = controller
    const canvas = map.getCanvas()
    const size: [number, number] = [canvas.clientWidth || 800, canvas.clientHeight || 600]
    anim.config
      .fetch(viewportBounds(map), size, controller.signal)
      .then((found) => {
        if (controller.signal.aborted || !canRun(anim) || !alive(map)) return
        let added = false
        for (const area of found) {
          if (anim.areas.has(area.id)) continue
          anim.areas.set(area.id, { area, animals: seedAnimals(area, anim.config.maxPerArea, anim.config.species) })
          added = true
        }
        // Keep the cache bounded if the user pans across all of Switzerland
        if (anim.areas.size > 120) {
          const drop = anim.areas.size - 120
          let n = 0
          for (const key of anim.areas.keys()) {
            if (n++ >= drop) break
            anim.areas.delete(key)
          }
          added = true
        }
        if (added) {
          rebuildAnimals(anim)
          sync(map, anim)
        }
      })
      .catch(() => {
        // Offline or aborted: layer tiles still draw without animated animals
      })
      .finally(() => {
        if (anim.abort === controller) anim.abort = null
      })
  }, FETCH_DEBOUNCE_MS)
}

function sync(map: maplibregl.Map, anim: AreaAnimator) {
  if (!canRun(anim)) {
    stopLoop(anim)
    cancelFetch(anim)
    mapCanvas(map).draw()
    return
  }
  mapCanvas(map).draw()
  if (!anim.animals.length || anim.raf || document.hidden || anim.moving) return
  anim.lastTs = performance.now()
  anim.lastPush = anim.lastTs
  const tick = (now: number) => {
    anim.raf = 0
    if (!alive(map) || !canRun(anim) || !anim.animals.length || anim.moving) return
    const dt = (now - anim.lastTs) / 1000
    anim.lastTs = now
    if (stepAnimals(anim.animals, dt)) anim.dirty = true
    if (anim.dirty && now - anim.lastPush >= frameMs()) {
      anim.dirty = false
      anim.lastPush = now
      mapCanvas(map).draw()
    }
    if (canRun(anim) && anim.animals.length && !document.hidden && !anim.moving) {
      anim.raf = requestAnimationFrame(tick)
    }
  }
  anim.raf = requestAnimationFrame(tick)
}

function createAreaAnimator(config: AreaConfig) {
  const animators = new WeakMap<maplibregl.Map, AreaAnimator>()

  const add = (map: maplibregl.Map) => {
    const anim: AreaAnimator = {
      config,
      enabled: false,
      areas: new Map(),
      animals: [],
      dirty: false,
      raf: 0,
      lastTs: 0,
      lastPush: 0,
      fetchTimer: 0,
      abort: null,
      moving: false,
      onVisibility: () => {
        if (document.hidden) stopLoop(anim)
        else sync(map, anim)
      },
    }
    animators.set(map, anim)
    mapCanvas(map).add(({ ctx, view, width, height, spot }) => {
      if (!canRun(anim) || !anim.animals.length) return false
      const shown = shownAnimals(anim.animals, map.getZoom(), paddedBounds(map), map.getBearing()).flatMap(({ animal, icon }) => {
        const { ground, hidden } = spot(animal, animal.lon, animal.lat, STANDS_M)
        const p = hidden ? null : view.project(animal.lon, animal.lat, ground)
        return p && p.x > -40 && p.x < width + 40 && p.y > -10 && p.y < height + 40 ? [{ p, icon }] : []
      })
      shown.sort((a, b) => a.p.y - b.p.y) // the nearer ones over those behind
      for (const { p, icon } of shown) {
        const sprite = spriteOf(icon)
        // Further away a little smaller, half as much as the ground (as MapLibre does its icons)
        const size = (SPRITE_SIZE / WILDLIFE_PIXEL_RATIO) * (0.5 + 0.5 * Math.min(p.scale, 2))
        const w = sprite.width * size
        const h = sprite.height * size
        ctx.drawImage(sprite, p.x - w / 2, p.y - h, w, h)
      }
      return shown.length > 0
    })
    document.addEventListener('visibilitychange', anim.onVisibility)
    const offAnimation = onAnimationChange(() => {
      sync(map, anim)
      if (canRun(anim)) scheduleFetch(map, anim)
    })
    map.on('movestart', (e) => {
      if (!e.originalEvent || !isPhone()) return
      anim.moving = true
      stopLoop(anim)
    })
    map.on('moveend', () => {
      if (anim.moving) anim.moving = false
      if (!canRun(anim)) return
      scheduleFetch(map, anim)
      sync(map, anim)
    })
    map.on('remove', () => {
      stopLoop(anim)
      cancelFetch(anim)
      document.removeEventListener('visibilitychange', anim.onVisibility)
      offAnimation()
      animators.delete(map)
    })
  }

  const setEnabled = (map: maplibregl.Map, enabled: boolean) => {
    const anim = animators.get(map)
    if (!anim || anim.enabled === enabled) return
    anim.enabled = enabled
    sync(map, anim)
    if (canRun(anim)) scheduleFetch(map, anim)
  }

  return { add, setEnabled }
}

const wildlife = createAreaAnimator({
  kind: 'wildlife',
  species: WILDLIFE_SPECIES,
  maxPerArea: 3,
  fetch: fetchWildlifeAreas,
})

const dogs = createAreaAnimator({
  kind: 'dogs',
  species: DOG_SPECIES,
  maxPerArea: 2,
  fetch: fetchDogAreas,
})

export const addWildlifeAnimator = wildlife.add
export const setWildlifeEnabled = wildlife.setEnabled
export const addDogAnimator = dogs.add
export const setDogsEnabled = dogs.setEnabled
