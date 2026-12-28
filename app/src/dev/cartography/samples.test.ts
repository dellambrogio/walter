import { describe, expect, it } from 'vitest'
import { LAYER_ORDER } from '../../ui/map/layerOrder'
import { SAMPLES } from './samples'

// Layers with no sample on #cartography: base maps, tiles and washes (shown there another way), what the pointer hits, 3D and
// WebGL layers, what moves (its sprites are shown), and the open place's sign (one of those shown, again)
const ELSEWHERE = /^(base-|overlay-|sun-|.*-raster$|.*-hit$|.*-3d$|clouds$|canopy$|trip-vehicles|map-sprites$|open-sign$)/

describe('the samples of #cartography', () => {
  it('has one for every layer the app draws flat', () => {
    const shown = new Set(SAMPLES.flatMap((s) => s.layers))
    expect(LAYER_ORDER.filter((id) => !ELSEWHERE.test(id) && !shown.has(id))).toEqual([])
  })

  it('names only layers of the map', () => {
    expect(SAMPLES.flatMap((s) => s.layers).filter((id) => !(LAYER_ORDER as readonly string[]).includes(id))).toEqual([])
  })
})
