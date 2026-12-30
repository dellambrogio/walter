import { describe, expect, it } from 'vitest'
import { accidentLines, accidentsSource, onMap, type Accident, type AccidentsFile } from './accidents'

const ACCIDENT: Accident = { date: '1969-12-12', place: 'Testdorf', canton: 'GR', height_m: 2637, aspect: 'SE', danger: '4-', dead: 1, caught: 2, buried: 2, activity: 'transportation.corridor' }
const file: AccidentsFile = {
  type: 'FeatureCollection',
  retrieved: '1969-12-26',
  features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [10, 47] }, properties: ACCIDENT }],
}

describe('avalanche accidents', () => {
  it('has the date and the place on the map', () => {
    expect(onMap(file, '1969-12-27').features[0].properties.text).toBe('12 Dec\nTestdorf')
  })

  it("doesn't show another season's, which starts in October", () => {
    expect(onMap(file, '1970-09-30').features).toHaveLength(1)
    expect(onMap(file, '1970-10-01').features).toHaveLength(0)
  })

  it('says what happened', () => {
    expect(accidentLines(ACCIDENT)).toEqual([
      'Avalanche accident · 12 Dec 1969',
      'Testdorf (GR)',
      '2 people caught, 2 fully buried, 1 died',
      `On a ski run or road · ${(2637).toLocaleString('de-CH')} m · SE slope`,
      'Danger forecast that day: 4-',
    ])
  })

  it('leaves out what is not reported', () => {
    const bare = { ...ACCIDENT, height_m: null, aspect: '', danger: '', dead: 0, caught: 1, buried: null, activity: '' }
    expect(accidentLines(bare)).toEqual(['Avalanche accident · 12 Dec 1969', 'Testdorf (GR)', '1 person caught'])
  })

  it('credits the SLF as it asks', () => {
    expect(accidentsSource('1969-12-26')).toBe('Source: WSL Institute for Snow and Avalanche Research SLF, retrieved on 26 Dec 1969')
  })
})
