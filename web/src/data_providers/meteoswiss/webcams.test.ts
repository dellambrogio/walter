import { describe, expect, it } from 'vitest'
import { webcamImage, takenAt, webcams } from './webcams'

describe('webcams', () => {
  it('keeps the cameras with a Roundshot panorama, in WGS84', () => {
    const description = (cam: string) => `<table><tr><td><img src="https://backend.roundshot.com/cams/${cam}/thumbnail" /></td></tr></table>`
    const file = {
      features: [
        {
          id: 'SMA',
          geometry: { coordinates: [2685089, 1248090] as [number, number] },
          properties: { station_name: 'Zürich / Fluntern', altitude: '574.30 m (Height a. ground: 10.00 m)', description: description('c270cf8b') },
        },
        { id: 'XXX', geometry: { coordinates: [2600000, 1200000] as [number, number] }, properties: { station_name: 'No image' } },
      ],
    }
    const result = webcams(file).features
    expect(result).toHaveLength(1)
    expect(result[0].properties).toEqual({ id: 'SMA', name: 'Zürich / Fluntern', height_m: 574, cam: 'c270cf8b' })
    const [lon, lat] = result[0].geometry.coordinates
    expect(lon).toBeCloseTo(8.566, 2)
    expect(lat).toBeCloseTo(47.378, 2)
  })
})

describe('webcamImage', () => {
  it("links a Roundshot by its id, or under its customer's name", () => {
    expect(webcamImage('c270cf8b')).toMatch(/^https:\/\/backend\.roundshot\.com\/cams\/c270cf8b\/thumbnail\?t=\d+$/)
    expect(webcamImage('examplepeak.roundshot.com/cams/1969', 'default')).toMatch(/^https:\/\/examplepeak\.roundshot\.com\/cams\/1969\/default\?t=\d+$/)
  })
})

describe('takenAt', () => {
  const link = (stamp: string) => `https://storage2.roundshot.com/5e56.54/2026-12-25/14-10-00/${stamp}_default.jpg`
  const now = new Date('2026-12-24T23:30:00Z') // already the 25th in Switzerland
  it('says the time, and the day when it is not today in Switzerland', () => {
    expect(takenAt(link('2026-12-25-00-20-00'), false, now)).toBe('Today, 00:20')
    expect(takenAt(link('2026-12-24-14-10-00'), false, now)).toBe('24 Dec, 14:10')
    expect(takenAt(link('2025-12-24-14-10-00'), false, now)).toBe('24 Dec 2025, 14:10')
  })
  it('turns a MeteoSwiss camera\'s UTC into Swiss time, in winter, in summer and over midnight', () => {
    expect(takenAt(link('2026-12-24-18-30-00'), true, now)).toBe('24 Dec, 19:30')
    expect(takenAt(link('2026-07-01-12-10-00'), true, now)).toBe('1 Jul, 14:10')
    expect(takenAt(link('2026-12-24-23-20-00'), true, now)).toBe('Today, 00:20')
  })
  it('is null when the link does not say', () => {
    expect(takenAt('https://backend.roundshot.com/cams/c270cf8b/default?t=1', true, now)).toBeNull()
  })
})
