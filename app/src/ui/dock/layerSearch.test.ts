import { describe, expect, it } from 'vitest'
import { BASE_MAPS } from '../../basemap/basemaps'
import { BASE_TEXT, basesFound, found, LAYER_TEXT, searching } from './layerSearch'
import { itemTile } from './tiles'

/** The layers a query finds, by id */
const layers = (query: string) =>
  (Object.keys(LAYER_TEXT) as (keyof typeof LAYER_TEXT)[]).filter((c) => found(query, itemTile(c).label, LAYER_TEXT[c].about, LAYER_TEXT[c].words))

describe('found', () => {
  it('finds a layer by its name, its description, its legend and its source', () => {
    expect(layers('snow depth')).toContain('snow')
    expect(layers('thunderstorm')).toEqual(['clouds'])
    expect(layers('new snow')).toEqual(['freshsnow'])
    expect(layers('considerable')).toEqual(['avalanches'])
    expect(layers('slf')).toEqual(['snow', 'freshsnow', 'avalanches'])
  })

  it('takes the words in any order, unfinished, whatever the case', () => {
    expect(layers('DEP sno')).toEqual(layers('snow depth'))
  })

  it('needs every word', () => {
    expect(layers('avalanche toilets')).toEqual([])
  })

  it("matches a word's start, not its middle", () => {
    expect(found('rain', 'Terrain and trains')).toBe(false)
  })

  it('ignores accents, and a plural finds the singular', () => {
    expect(found('foehn zurich', 'Föhn, foehn, Zürich')).toBe(true)
    expect(found('huts', 'SAC hut')).toBe(true)
  })

  it('finds everything with nothing to search', () => {
    expect(found('  ', 'Fog')).toBe(true)
    expect(searching(' - ')).toBe(false)
  })
})

describe('the base maps', () => {
  it('each have their text', () => {
    for (const b of BASE_MAPS) expect(BASE_TEXT[b.id], b.id).toBeDefined()
  })

  it('are found by it', () => {
    expect(basesFound('satellite', 'Base Maps').map((b) => b.id)).toEqual(['aerial'])
    expect(basesFound('aerial', 'Base Maps').map((b) => b.id)).toEqual(['aerial']) // its name before
  })
})
