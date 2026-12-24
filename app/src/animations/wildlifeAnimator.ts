// Animates Swiss alpine wildlife inside FOEN wildlife areas (deer, ibex, chamois, marmots) and white herd guardian
// dogs inside FOEN guardian-dog alps, only when each layer is enabled, zoomed in (>= DOT_ZOOM), and Animate map is on.

import type * as maplibregl from 'maplibre-gl'
import { fetchDogAreas, fetchWildlifeAreas, type WildlifeArea } from '../data_providers/geoadmin/api'
import type { BBox } from '../data_providers/swisstopo/types'
import { EMPTY, alive, setData } from '../layers/common'
import { provideImage } from '../layers/lazyImages'
import { loadAnimation, onAnimationChange } from '../storage/store'
import { addLayer } from '../ui/map/layerOrder'
import { isPhone } from '../ui/shared/platform'
import { DOT_ZOOM } from './tripVehicles'
import {
  DOG_SPECIES,
  WILDLIFE_SPECIES,
  buildAnimalFeatures,
  seedAnimals,
  stepAnimals,
  type AnimalKind,
  type WildlifeAnimal,
} from './wildlifeAnimals'
import { WILDLIFE_PIXEL_RATIO, WILDLIFE_SPRITES } from './wildlifeSprites'

const MIN_FETCH_ZOOM = DOT_ZOOM
const FETCH_DEBOUNCE_MS = 350
// Animals walk slowly (1.8–3.8 m/s ≈ 0.25 px/s at z13): 5 fps desktop / ~3 fps phone keeps CPU minimal
const DESKTOP_FRAME_MS = 200
const PHONE_FRAME_MS = 330
const frameMs = () => (isPhone() ? PHONE_FRAME_MS : DESKTOP_FRAME_MS)
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

type AreaEntry = { area: WildlifeArea; animals: WildlifeAnimal[] }

type AreaConfig = {
  sourceId: string
  layerId: string
  species: readonly AnimalKind[]
  maxPerArea: number
  fetch: (bounds: BBox, size: [number, number], signal?: AbortSignal) => Promise<WildlifeArea[]>
}

type AreaAnimator = {
  config: AreaConfig
  enabled: boolean
  areas: Map<number, AreaEntry>
  animals: WildlifeAnimal[]
  hasData: boolean
  dirty: boolean
  raf: number
  lastTs: number
  lastPush: number
  fetchTimer: number
  abort: AbortController | null
  moving: boolean
  onVisibility: () => void
}

const canRun = (anim: AreaAnimator) => anim.enabled && loadAnimation() && !reducedMotion()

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

function clearData(map: maplibregl.Map, anim: AreaAnimator) {
  if (!anim.hasData) return
  anim.hasData = false
  setData(map, anim.config.sourceId, EMPTY)
}

function push(map: maplibregl.Map, anim: AreaAnimator) {
  if (!anim.animals.length) return clearData(map, anim)
  const fc = buildAnimalFeatures(anim.animals, map.getZoom(), paddedBounds(map), map.getBearing())
  if (!fc.features.length) return clearData(map, anim)
  anim.hasData = true
  setData(map, anim.config.sourceId, fc)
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
    clearData(map, anim)
    return
  }
  push(map, anim)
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
      push(map, anim)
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
    map.addSource(config.sourceId, { type: 'geojson', data: EMPTY })
    for (const [id, draw] of Object.entries(WILDLIFE_SPRITES)) {
      if (id.startsWith(`wildlife-`) && config.species.some((s) => id.startsWith(`wildlife-${s}-`))) {
        provideImage(map, id, draw, { pixelRatio: WILDLIFE_PIXEL_RATIO })
      }
    }
    addLayer(map, {
      id: config.layerId,
      type: 'symbol',
      source: config.sourceId,
      layout: {
        'icon-image': ['get', 'icon'] as maplibregl.ExpressionSpecification,
        'icon-size': 1.75,
        'icon-anchor': 'bottom',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
        'icon-rotation-alignment': 'viewport',
        'icon-pitch-alignment': 'viewport',
      },
      paint: { 'icon-opacity': ['get', 'opacity'] as maplibregl.ExpressionSpecification },
    })

    const anim: AreaAnimator = {
      config,
      enabled: false,
      areas: new Map(),
      animals: [],
      hasData: false,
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
  sourceId: 'wildlife-animals',
  layerId: 'wildlife-animals',
  species: WILDLIFE_SPECIES,
  maxPerArea: 3,
  fetch: fetchWildlifeAreas,
})

const dogs = createAreaAnimator({
  sourceId: 'guardian-dogs',
  layerId: 'guardian-dogs',
  species: DOG_SPECIES,
  maxPerArea: 2,
  fetch: fetchDogAreas,
})

export const addWildlifeAnimator = wildlife.add
export const setWildlifeEnabled = wildlife.setEnabled
export const addDogAnimator = dogs.add
export const setDogsEnabled = dogs.setEnabled
