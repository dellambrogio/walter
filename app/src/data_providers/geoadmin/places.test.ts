import { describe, expect, it } from 'vitest'
import { toPlaces, type SearchResult } from './places'

const r = (id: number, origin: string, label: string, box: string, objectclass?: string): SearchResult => {
  const n = box.match(/-?\d+(\.\d+)?/g)!.map(Number)
  return { id, attrs: { origin, objectclass, label, lon: (n[0] + n[2]) / 2, lat: (n[1] + n[3]) / 2, geom_st_box2d: box } }
}

describe('toPlaces', () => {
  it('keeps peaks, landscapes and towns, drops buildings and rail tracks, and lists the exact name first', () => {
    const places = toPlaces('säntis', [
      r(1, 'gazetteer', '<i>Populated Place</i> <b>Säntisblick</b> (TG) - Pfyn', 'BOX(8.97 47.60,8.97 47.60)', 'TLM_SIEDLUNGSNAME'),
      r(2, 'gazetteer', '<i>Building</i> <b>Säntis - das Hotel</b> (AR) - Hundwil', 'BOX(9.3 47.2,9.3 47.2)', 'TLM_GEBAEUDE'),
      r(3, 'gazetteer', '<i>Alpin peak</i> <b>Säntis</b> (AI) - Schwende-Rüte', 'BOX(9.343 47.249,9.343 47.249)', 'TLM_NAME_PKT'),
      r(4, 'gazetteer', '<i>Standard railway track</i> <b>Säntisbahn</b> (AR) - Hundwil', 'BOX(9.3 47.2,9.31 47.21)', 'TLM_EISENBAHN'),
    ])
    expect(places.map((p) => [p.name, p.kind, p.where])).toEqual([
      ['Säntis', 'Peak', 'AI · Schwende-Rüte'],
      ['Säntisblick', 'Village', 'TG · Pfyn'],
    ])
    expect(places[0].bbox).toBeNull()
    expect(places[0].center).toEqual([9.343, 47.249])
  })

  it('reads a municipality, keeps an area’s extent, and lists a landscape’s names once', () => {
    const places = toPlaces('engadin', [
      r(1, 'gg25', '<b>Sils im Engadin/Segl (GR)</b>', 'BOX(9.671 46.339,9.836 46.462)'),
      r(2, 'gazetteer', '<i>Landscape</i> <b>Alta Engadina</b> (GR) - La Punt Chamues-ch,Bregaglia,Samedan', 'BOX(9.66 46.327,10.106 46.699)', 'TLM_GEBIETSNAME'),
      r(3, 'gazetteer', '<i>Landscape</i> <b>Oberengadin</b> (GR) - La Punt Chamues-ch,Bregaglia,Samedan', 'BOX(9.66 46.327,10.106 46.699)', 'TLM_GEBIETSNAME'),
    ])
    expect(places.map((p) => [p.name, p.kind, p.where])).toEqual([
      ['Sils im Engadin/Segl', 'Municipality', 'GR'],
      ['Alta Engadina', 'Landscape', 'GR · La Punt Chamues-ch, Bregaglia…'],
    ])
    expect(places[0].bbox).toEqual([9.671, 46.339, 9.836, 46.462])
  })

  it('merges a village with the municipality named after it, and keeps one of the same name elsewhere', () => {
    const places = toPlaces('grindelwald', [
      r(1, 'gg25', '<b>Grindelwald (BE)</b>', 'BOX(7.936 46.546,8.144 46.694)'),
      r(2, 'gazetteer', '<i>Populated Place</i> <b>Grindelwald</b> (LU) - Werthenstein', 'BOX(8.097 47.033,8.097 47.033)', 'TLM_SIEDLUNGSNAME'),
      r(3, 'gazetteer', '<i>Populated Place</i> <b>Grindelwald</b> (BE) - Grindelwald', 'BOX(8.029 46.625,8.029 46.625)', 'TLM_SIEDLUNGSNAME'),
    ])
    expect(places.map((p) => [p.kind, p.where])).toEqual([['Municipality', 'BE'], ['Village', 'LU · Werthenstein']])
    expect(places[0].center).toEqual([8.029, 46.625])
    expect(places[0].bbox).toEqual([7.936, 46.546, 8.144, 46.694])
  })

  it('lists a name found twice (with a stray line break) once', () => {
    const places = toPlaces('zermatt', [
      r(1, 'gazetteer', '<b>Zermatt</b> (VS) - Zermatt', 'BOX(7.749 46.02,7.749 46.02)', 'TLM_SIEDLUNGSNAME'),
      r(2, 'gazetteer', '<b>Zermatt\n</b> (VS) - Zermatt', 'BOX(7.749 46.02,7.749 46.02)', 'TLM_SIEDLUNGSNAME'),
    ])
    expect(places.map((p) => [p.name, p.where])).toEqual([['Zermatt', 'VS']])
  })
})
