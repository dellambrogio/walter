import { describe, expect, it } from 'vitest'
import { isOwnState, ownState, readCamera, readHike, readLayers, siteLink, writeCamera, writeHike, writeLayers } from './deeplink'

describe('deep links', () => {
  it('round-trips the map view, with bearing and tilt only when set', () => {
    const params = new URLSearchParams()
    writeCamera({ lon: 7.623456789, lat: 47.261234567, zoom: 11.234, bearing: 0, pitch: 0 }, params)
    expect(params.get('map')).toBe('11.23/47.26123/7.62346')
    expect(readCamera(params)).toEqual({ lon: 7.62346, lat: 47.26123, zoom: 11.23, bearing: 0, pitch: 0 })
    writeCamera({ lon: 8, lat: 46.5, zoom: 13, bearing: -29.6, pitch: 60.2 }, params)
    expect(params.get('map')).toBe('13/46.5/8/-30/60')
    expect(readCamera(params)?.pitch).toBe(60)
  })

  it('ignores a broken map view', () => {
    for (const map of ['', '12/46', '12/abc/8', '30/46/8', '12/95/8']) expect(readCamera(new URLSearchParams({ map }))).toBeNull()
  })

  it('round-trips the layers and drops unknown ones', () => {
    const params = new URLSearchParams()
    writeLayers({ base: 'light', overlays: ['trails', 'lifts'], terrain: true }, params)
    expect(params.toString()).toBe('base=light&ov=trails%2Clifts&3d=1')
    expect(readLayers(params, 'winter')).toEqual({ base: 'light', overlays: ['trails', 'lifts'], terrain: true })
    const hidden = new URLSearchParams()
    writeLayers({ base: 'light', overlays: ['trails'], terrain: false, hideRoutes: true }, hidden)
    expect(hidden.toString()).toBe('base=light&ov=trails&routes=0')
    expect(readLayers(hidden, 'winter')).toEqual({ base: 'light', overlays: ['trails'], terrain: false, hideRoutes: true })
    expect(readLayers(new URLSearchParams('base=light&ov=trails,nope'), 'winter')?.overlays).toEqual(['trails'])
    expect(readLayers(new URLSearchParams('base=light&ov='), 'winter')?.overlays).toEqual([])
    expect(readLayers(new URLSearchParams('base=nope'), 'winter')).toBeNull()
    expect(readLayers(new URLSearchParams('stage=1.01'), 'winter')).toBeNull()
    // only the layers, or a base map there is no more: on the usual one
    expect(readLayers(new URLSearchParams('ov=trails'), 'winter')).toEqual({ base: 'winter', overlays: ['trails'], terrain: false })
    expect(readLayers(new URLSearchParams('base=nope&ov=trails'), 'winter')?.base).toBe('winter')
  })

  it('round-trips a shared hike, its name only when it has one', () => {
    const params = new URLSearchParams()
    writeHike({ name: ' Eiger walk ', waypoints: [[7.123456789, 46.5], [8, 46.654321]] }, params)
    expect(params.get('hike')).toBe('7.12346,46.5/8,46.65432')
    expect(readHike(params)).toEqual({ name: 'Eiger walk', waypoints: [[7.12346, 46.5], [8, 46.65432]] })
    const unnamed = new URLSearchParams()
    writeHike({ name: null, waypoints: [[7, 46], [8, 47]] }, unnamed)
    expect(unnamed.has('name')).toBe(false)
    for (const hike of ['', '7,46', '7,46/8', '7,46/8,abc', '7,46/8,', '7,46/200,47']) expect(readHike(new URLSearchParams({ hike }))).toBeNull()
  })
})

describe("a link to share", () => {
  it("is the site's, also from the iPhone app", () => {
    expect(siteLink('walter://heywalter.ch/#stage=5.05')).toBe('https://heywalter.ch/#stage=5.05')
    for (const same of ['https://heywalter.ch/#stage=5.05', 'http://localhost:5173/#name=walter:']) expect(siteLink(same)).toBe(same)
  })
})

describe('history entries', () => {
  it("tell the app's own entries (Back, Forward) from a link opened in the tab (LN-03)", () => {
    expect(isOwnState(null)).toBe(false) // a hash typed into the address bar: the browser's new entry
    expect(isOwnState({ panel: true })).toBe(false)
    expect(isOwnState(ownState(null))).toBe(true)
    expect(ownState({ panel: true })).toEqual({ panel: true, walter: true }) // what was there is kept
    expect(ownState(null, { panel: true })).toEqual({ panel: true, walter: true })
  })
})
