import { describe, expect, it } from 'vitest'
import type { TripTrack } from '../data_providers/opentransportdata/api'
import {
  DOT_ZOOM,
  VEHICLE_DOT_COLOR,
  buildVehicleFeatures,
  buildVehicles,
  REAL_ZOOM,
  ZOOM_OUT_SPEEDUP,
  metersPerPixel,
  minIconScale,
  pingPong,
  prepareDraftLegs,
  prepareLeg,
  prepareRideLegs,
  prepareStageLegs,
  prepareTrailLegs,
  prepareTripLegs,
  samplePose,
  stepLegs,
  syncLegScale,
  vehicleKind,
  vehicleSize,
  vehicleWorldScale,
  type VehicleMeshPart,
} from './tripVehicles'
import { buildVehicleMeshScene, meshFor } from './vehicleMeshes'
import { ROUTE_LINES } from '../layers/sports'

const northLine: [number, number][] = [
  [8.5, 47.0],
  [8.5, 47.1], // ~11.1 km due north
]

const eastLine: [number, number][] = [
  [8.0, 47.0],
  [8.1, 47.0], // ~7.6 km due east
]

describe('tripVehicles', () => {
  it('maps OJP and stage leg modes to vehicle kinds', () => {
    expect(vehicleKind('rail')).toBe('train')
    expect(vehicleKind('metro')).toBe('train')
    expect(vehicleKind('tram')).toBe('tram')
    expect(vehicleKind('bus')).toBe('bus')
    expect(vehicleKind('coach')).toBe('bus')
    expect(vehicleKind('trolleyBus')).toBe('bus')
    expect(vehicleKind('telecabin')).toBe('cable_car')
    expect(vehicleKind('cable_car')).toBe('cable_car')
    expect(vehicleKind('gondola')).toBe('gondola')
    expect(vehicleKind('chairlift')).toBe('chairlift')
    expect(vehicleKind('funicular')).toBe('funicular')
    expect(vehicleKind('water')).toBe('boat')
    expect(vehicleKind('boat')).toBe('boat')
    expect(vehicleKind(null)).toBeNull()
    expect(vehicleKind('walk')).toBeNull()
  })

  it('computes polyline length and compass bearing accurately', () => {
    const north = prepareLeg('rail', northLine)!
    expect(north.totalM).toBeGreaterThan(11_000)
    expect(north.totalM).toBeLessThan(11_200)
    const pN = samplePose(north, north.totalM / 2, 50)
    expect(pN.lon).toBeCloseTo(8.5, 5)
    expect(pN.lat).toBeCloseTo(47.05, 5)
    expect(pN.bearing).toBeCloseTo(0, 1)

    const east = prepareLeg('bus', eastLine)!
    const pE = samplePose(east, east.totalM / 2, 50)
    expect(pE.bearing).toBeCloseTo(90, 1)
  })

  it('prepares only public transport LineStrings from a TripTrack', () => {
    const track: TripTrack = {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', geometry: { type: 'LineString', coordinates: northLine }, properties: { kind: 'pt', mode: 'rail', line: 'IC 2', to: 'Arth-Goldau', way: 'out' } },
        { type: 'Feature', geometry: { type: 'LineString', coordinates: eastLine }, properties: { kind: 'walk', mode: null, line: null, to: null, way: 'out' } },
        { type: 'Feature', geometry: { type: 'Point', coordinates: [8.5, 47.1] }, properties: { kind: 'change', mode: null, line: null, to: 'Arth-Goldau', way: 'out' } },
      ],
    }
    const legs = prepareTripLegs(track)
    expect(legs).toHaveLength(1)
    expect(legs[0].kind).toBe('train')
  })

  it('prepares stage non-walked legs', () => {
    const legs = prepareStageLegs([
      { type: 'Feature', geometry: { type: 'LineString', coordinates: northLine }, properties: { mode: 'boat' } },
      { type: 'Feature', geometry: { type: 'LineString', coordinates: eastLine }, properties: { mode: 'cable_car' } },
    ])
    expect(legs.map((l) => l.kind)).toEqual(['boat', 'cable_car'])
  })

  it('ping-pongs cable cars with station dwell and opposing motion', () => {
    expect(pingPong(0.05)).toEqual({ frac: 0, dir: 1, moving: 0 })
    expect(pingPong(0.31).frac).toBeCloseTo(0.5, 2)
    expect(pingPong(0.31).dir).toBe(1)
    expect(pingPong(0.31).moving).toBeCloseTo(1, 2)
    expect(pingPong(0.55)).toEqual({ frac: 1, dir: -1, moving: 0 })
    expect(pingPong(0.81).frac).toBeCloseTo(0.5, 2)
    expect(pingPong(0.81).dir).toBe(-1)
  })

  it('emits an articulated 3-part train on a rail leg and bends smoothly', () => {
    const leg = prepareLeg('rail', northLine, 0.5)!
    const fc = buildVehicleFeatures([leg], DOT_ZOOM)
    const icons = fc.features.map((f) => f.properties.icon)
    expect(icons).toContain('vehicle-train-head')
    expect(icons.filter((i) => i === 'vehicle-train-car').length).toBeGreaterThanOrEqual(2)
    expect(fc.features.every((f) => !f.properties.upright)).toBe(true)
  })

  it('emits two opposing upright cabins on a cable car leg', () => {
    const leg = prepareLeg('telecabin', [[8.5, 47.0], [8.5, 47.02]], 0.25)!
    const fc = buildVehicleFeatures([leg], 13)
    expect(fc.features).toHaveLength(2)
    expect(fc.features.every((f) => f.properties.icon === 'vehicle-cable-car' && f.properties.upright)).toBe(true)
    // Opposing cabins are offset laterally so they pass beside each other
    const [a, b] = fc.features.map((f) => f.geometry.coordinates[0])
    expect(a).not.toBe(b)
  })

  it('emits uphill and downhill cabins on a gondola leg', () => {
    const leg = prepareLeg('gondola', [[8.5, 47.0], [8.5, 47.02]], 0.3)!
    const fc = buildVehicleFeatures([leg], 13)
    expect(fc.features.length).toBeGreaterThanOrEqual(2)
    expect(fc.features.every((f) => f.properties.icon === 'vehicle-gondola' && f.properties.upright)).toBe(true)
  })

  it('spaces trains, buses and hikers about a screen apart, and at most two gondola cabins each way', () => {
    const longLine: [number, number][] = [[7.0, 46.5], [8.5, 47.5]] // ~160 km, a long train leg
    for (const zoom of [8, 10, 13, 16]) {
      for (const mode of ['rail', 'bus', 'hiker']) {
        const leg = prepareLeg(mode, longLine, 0.5)!
        const heads = buildVehicles([leg], zoom).filter((v) => v.part !== 'train-car' && v.opacity > 0.5)
        expect(heads.length).toBeGreaterThan(0)
        const px = heads.map((v) => v.distM / metersPerPixel(leg.midLat, zoom)).sort((a, b) => a - b)
        for (let i = 1; i < px.length; i++) expect(px[i] - px[i - 1]).toBeGreaterThan(600)
      }
      expect(buildVehicles([prepareLeg('gondola', northLine, 0.3)!], zoom).length).toBeLessThanOrEqual(4)
    }
  })

  it('moves at natural speed (hikers and skiers 10 times) zoomed in, never faster, and faster zoomed out', () => {
    const metres = (mode: string, zoom: number) => {
      const leg = prepareLeg(mode, northLine, 0)!
      for (let i = 0; i < 100; i++) stepLegs([leg], 0.1, zoom) // 10 s
      return leg.phase * leg.totalM
    }
    for (const [mode, mps] of [['bus', 11], ['gondola', 5], ['hiker', 11], ['skier', 33]] as const) {
      for (const zoom of [REAL_ZOOM, 18, 20]) expect(metres(mode, zoom)).toBeCloseTo(10 * mps, 0) // never faster zoomed in
      expect(metres(mode, REAL_ZOOM - 2)).toBeCloseTo(10 * mps * ZOOM_OUT_SPEEDUP ** 2, 0) // two levels out
    }
  })

  it('walks the hiker start to end, facing the way it goes on a rotated map', () => {
    const leg = prepareLeg('hiker', eastLine, 0.2)! // going east
    const before = buildVehicles([leg], 14)[0]
    stepLegs([leg], 0.1, 14)
    const after = buildVehicles([leg], 14)[0]
    expect(after.lon).toBeGreaterThan(before.lon)
    expect(after.icon.startsWith('vehicle-hiker-r')).toBe(true)
    // Map turned upside down (bearing 180): east is to the left on screen
    expect(buildVehicles([leg], 14, undefined, 180)[0].icon.startsWith('vehicle-hiker-l')).toBe(true)
  })

  it('advances phases without jumping when dt is large (background tab resume)', () => {
    const leg = prepareLeg('bus', eastLine, 0.2)!
    const before = leg.phase
    stepLegs([leg], 10, 11) // 10s jump clamped to 0.1s
    expect(leg.phase).toBeGreaterThan(before)
    expect(leg.phase - before).toBeLessThan(0.05)
  })

  it('culls legs outside the viewport bounds and hides tiny zoomed-out stubs', () => {
    const leg = prepareLeg('bus', eastLine, 0.5)!
    // Outside viewport
    expect(buildVehicleFeatures([leg], 11, [6.0, 46.0, 7.0, 46.5]).features).toHaveLength(0)
    // Inside viewport at zoom 11
    expect(buildVehicleFeatures([leg], 11, [7.9, 46.9, 8.2, 47.1]).features.length).toBeGreaterThan(0)
    // Very short leg at low zoom (< 22 px)
    const tiny = prepareLeg('bus', [[8.5, 47.0], [8.5, 47.001]], 0.5)!
    expect(tiny.totalM / metersPerPixel(47, 7)).toBeLessThan(1)
    expect(buildVehicleFeatures([tiny], 7).features).toHaveLength(0)
  })

  it('keeps a readable mini size when zoomed out and scales to natural real-world size when zoomed in', () => {
    // Zoomed out: clamped to the minimum readable icon scale
    expect(vehicleSize('train', 10, 47)).toBeCloseTo(minIconScale(10), 5)
    expect(vehicleSize('bus', 14, 47)).toBeCloseTo(minIconScale(14), 5)
    // Zoomed in: scales naturally with the map (doubling each zoom level to match real-world metres)
    const trainZ17 = vehicleSize('train', 17, 47)
    const trainZ18 = vehicleSize('train', 18, 47)
    expect(trainZ17).toBeGreaterThan(1.5)
    expect(trainZ18 / trainZ17).toBeCloseTo(2, 5)

    const busZ18 = vehicleSize('bus', 18, 47)
    const busZ19 = vehicleSize('bus', 19, 47)
    expect(busZ18).toBeGreaterThan(1.5)
    expect(busZ19 / busZ18).toBeCloseTo(2, 5)

    // Train coach (~24 m) renders noticeably larger than a bus (~12 m) at the same street-level zoom
    expect(trainZ18).toBeGreaterThan(busZ18)
  })

  it('sends a rider along each stretch of a cycling, mountain bike or skating route, facing the way it goes', () => {
    for (const rider of ['cyclist', 'biker', 'skater'] as const) {
      const legs = prepareRideLegs(rider, [eastLine, [...eastLine].reverse()])
      expect(legs.map((l) => l.kind)).toEqual([rider, rider])
      legs.forEach((l) => (l.phase = 0.5))
      const seen = new Set(buildVehicleFeatures(legs, 15).features.map(({ properties: p }) => `${p.icon.replace(/\d+$/, '')} ${p.bearing} ${p.upright}`))
      // always standing; a bike turned the way the road goes (east: a quarter of the ways round), a skater seen from the side
      expect(seen).toEqual(new Set(rider === 'skater' ? ['vehicle-skater-r 0 true', 'vehicle-skater-l 0 true'] : [`vehicle-${rider}-9- 0 true`, `vehicle-${rider}-27- 0 true`]))
      expect(VEHICLE_DOT_COLOR[rider]).toBe(ROUTE_LINES.find((r) => r.id === { cyclist: 'cycling', biker: 'mtb', skater: 'skating' }[rider])!.color)
    }
  })

  it('animates hikers and cross-country skiers with compact minimum size and left/right facing', () => {
    const skiLegs = prepareTrailLegs({
      kind: 'ski',
      geometry: { type: 'MultiLineString', coordinates: [eastLine, [...eastLine].reverse()] },
    })
    expect(skiLegs).toHaveLength(2)
    expect(skiLegs.every((l) => l.kind === 'skier')).toBe(true)

    const eastFeatures = buildVehicleFeatures([skiLegs[0]], 12)
    const westFeatures = buildVehicleFeatures([skiLegs[1]], 12)
    expect(eastFeatures.features.every((f) => f.properties.icon.startsWith('vehicle-skier-r') && f.properties.anchor === 'bottom')).toBe(true)
    expect(westFeatures.features.every((f) => f.properties.icon.startsWith('vehicle-skier-l') && f.properties.anchor === 'bottom')).toBe(true)

    const draftLegs = prepareDraftLegs({ coordinates: [[8.0, 47.0, 500], [8.05, 47.0, 700]] })
    expect(draftLegs).toHaveLength(1)
    expect(draftLegs[0].kind).toBe('hiker')
    const strideBefore = draftLegs[0].stride
    stepLegs(draftLegs, 0.05, 12)
    expect(draftLegs[0].stride).toBeGreaterThan(strideBefore)

    // Compact minimum size when zoomed out, natural real-world 1.0 scale in 3D when zoomed all the way in
    expect(vehicleSize('hiker', 12, 47)).toBeCloseTo(minIconScale(12, 'hiker'), 5)
    expect(vehicleWorldScale('train', 18, 47)).toBe(1)
    expect(vehicleWorldScale('hiker', 12, 47)).toBeGreaterThan(10)
    expect(vehicleWorldScale('hiker', 20, 47)).toBe(1)
  })

  it('builds valid 3D low-poly meshes and packs a scene for all vehicle and person parts', () => {
    const parts: VehicleMeshPart[] = [
      'train-head', 'train-car', 'tram-head', 'tram-car', 'bus',
      'cable-car', 'gondola', 'chairlift', 'funicular', 'boat', 'hiker', 'skier',
    ]
    for (const part of parts) {
      const mesh = meshFor(part, 0.7)
      expect(mesh.vertexCount).toBeGreaterThan(12)
      expect(mesh.vertexCount % 3).toBe(0)
      expect(mesh.positions.length).toBe(mesh.vertexCount * 3)
      expect(mesh.normals.length).toBe(mesh.vertexCount * 3)
      expect(mesh.colors.length).toBe(mesh.vertexCount * 4)
      // Spot-check unit normal length on first vertex
      const nLen = Math.hypot(mesh.normals[0], mesh.normals[1], mesh.normals[2])
      expect(nLen).toBeCloseTo(1, 4)
    }

    const legs = [prepareLeg('rail', northLine, 0.5)!, prepareLeg('hiker', eastLine, 0.5)!]
    const instances = buildVehicles(legs, 14)
    const scene = buildVehicleMeshScene(instances, [8.25, 47.0], () => ({ z: 1200, slope: 0.1 }))
    expect(scene.vertexCount).toBeGreaterThan(100)
    expect(scene.anchors[2]).toBe(1200)
    expect(Number.isFinite(scene.offsets[0])).toBe(true)
  })

  it('prevents hikers from flipping left/right when walking nearly due north or south', () => {
    const leg = prepareLeg('hiker', eastLine, 0.5)!
    // Clearly east -> faces right
    expect(buildVehicles([leg], 14, undefined, 0)[0].icon.startsWith('vehicle-hiker-r')).toBe(true)
    // Rotate map so trail points slightly west of north (354°) -> within ±14° deadband, stays right
    expect(buildVehicles([leg], 14, undefined, 96)[0].icon.startsWith('vehicle-hiker-r')).toBe(true)
    // Clearly west -> switches to left
    expect(buildVehicles([leg], 14, undefined, 180)[0].icon.startsWith('vehicle-hiker-l')).toBe(true)
    // Rotate map so trail points slightly east of north (6°) -> within ±14° deadband, stays left
    expect(buildVehicles([leg], 14, undefined, 84)[0].icon.startsWith('vehicle-hiker-l')).toBe(true)
  })

  it('fades short legs in smoothly while zooming instead of popping', () => {
    const leg = prepareLeg('bus', [[8.5, 47.0], [8.5, 47.005]], 0.5)! // ~556 m
    // At zoom 12.5, leg is ~30 px (midway through the 22..38 px fade ramp)
    const mid = buildVehicles([leg], 12.5)
    expect(mid.length).toBeGreaterThan(0)
    expect(mid[0].opacity).toBeGreaterThan(0.05)
    expect(mid[0].opacity).toBeLessThan(0.95)
    // Zoomed way in, full opacity
    const close = buildVehicles([leg], 15)
    expect(close[0].opacity).toBeCloseTo(1, 2)
  })

  it('applies gentle sway to aerial cabins and preserves unit normals in 3D scene builds', () => {
    const cable = prepareLeg('telecabin', [[8.5, 47.0], [8.5, 47.02]], 0.31)!
    stepLegs([cable], 0.05, 13, true)
    const instances = buildVehicles([cable], 13, undefined, 0, true)
    expect(instances.length).toBe(2)
    expect(Math.abs(instances[0].sway ?? 0)).toBeLessThan(0.05)
    const scene = buildVehicleMeshScene(instances, [8.5, 47.01], () => ({ z: 900, slope: 0 }))
    expect(scene.vertexCount).toBeGreaterThan(0)
    const nLen = Math.hypot(scene.normals[0], scene.normals[1], scene.normals[2])
    expect(nLen).toBeCloseTo(1, 4)

    // Boat carries subtle lake swell sway and bob
    const boat = prepareLeg('boat', eastLine, 0.5)!
    stepLegs([boat], 0.5, 13, true)
    const boatInst = buildVehicles([boat], 13, undefined, 0, true)
    expect(boatInst.length).toBeGreaterThan(0)
    expect(Number.isFinite(boatInst[0].bob)).toBe(true)
    expect(Math.abs(boatInst[0].sway ?? 0)).toBeLessThan(0.03)
  })

  it('reuses the output instance array in buildVehicles without stale entries', () => {
    const leg = prepareLeg('bus', eastLine, 0.5)!
    const buf: ReturnType<typeof buildVehicles> = []
    buildVehicles([leg], 13, undefined, 0, true, buf)
    expect(buf.length).toBeGreaterThan(0)
    const same = buildVehicles([], 13, undefined, 0, true, buf)
    expect(same).toBe(buf)
    expect(buf.length).toBe(0)
  })

  it('keeps a 3D train head at the same track position when zooming changes consist length', () => {
    const leg = prepareLeg('rail', northLine, 0.4)!
    stepLegs([leg], 0.001, 10, true)
    const before = buildVehicles([leg], 10, undefined, 0, true).find((v) => v.part === 'train-head')!
    // Zoom in sharply from 10 to 14 with a tiny dt: head distance should barely move (no backward jump!)
    stepLegs([leg], 0.001, 14, true)
    const after = buildVehicles([leg], 14, undefined, 0, true).find((v) => v.part === 'train-head')!
    expect(Math.abs(after.distM - before.distM)).toBeLessThan(10)
  })

  it('assigns distinct slotKeys to multiple vehicles and cars on the same leg', () => {
    const longLine: [number, number][] = [[7.0, 46.5], [8.5, 47.5]]
    const leg = prepareLeg('rail', longLine, 0.5)!
    const instances = buildVehicles([leg], 12, undefined, 0, true)
    const keys = instances.map((v) => v.slotKey)
    expect(new Set(keys).size).toBe(instances.length)
  })

  it('keeps train head position locked across 2D-to-3D switches via syncLegScale', () => {
    const leg = prepareLeg('rail', northLine, 0.45)!
    syncLegScale([leg], 12, false)
    const head2d = buildVehicles([leg], 12, undefined, 0, false).find((v) => v.part === 'train-head')!
    syncLegScale([leg], 12, true)
    const head3d = buildVehicles([leg], 12, undefined, 0, true).find((v) => v.part === 'train-head')!
    expect(Math.abs(head3d.distM - head2d.distM)).toBeLessThan(1)
  })

  it('shows only small colored dots (one per train) when zoomed out below DOT_ZOOM', () => {
    const train = prepareLeg('rail', northLine, 0.5)!
    const bus = prepareLeg('bus', eastLine, 0.5)!
    const lift = prepareLeg('telecabin', [[8.5, 47.0], [8.5, 47.02]], 0.25)!
    const fc = buildVehicleFeatures([train, bus, lift], DOT_ZOOM - 1.5)
    expect(fc.features.length).toBe(4) // 1 dot for train, 1 dot for bus, 2 opposing dots for cable car
    expect(fc.features.every((f) => f.properties.dot === true)).toBe(true)
    const colors = fc.features.map((f) => f.properties.color)
    expect(colors).toContain(VEHICLE_DOT_COLOR.train) // red
    expect(colors).toContain(VEHICLE_DOT_COLOR.bus) // yellow
    expect(colors).toContain(VEHICLE_DOT_COLOR.cable_car) // black

    // Zoomed back in: full sprites, not dots
    const close = buildVehicleFeatures([train], DOT_ZOOM + 0.5)
    expect(close.features.length).toBeGreaterThanOrEqual(3)
    expect(close.features.every((f) => f.properties.dot === false)).toBe(true)
  })
})
