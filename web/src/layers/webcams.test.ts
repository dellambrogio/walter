import { describe, expect, it } from 'vitest'
import type { WebcamCollection } from '../data_providers/meteoswiss/api'
import type { CrawledWebcamCollection, CrawledWebcamProperties } from '../data_providers/webcams/api'
import { hasPicture, mergeWebcams } from './webcams'

const point = (lon: number, lat: number): GeoJSON.Point => ({ type: 'Point', coordinates: [lon, lat] })

const meteo: WebcamCollection = {
  type: 'FeatureCollection',
  features: [{ type: 'Feature', geometry: point(8.5, 47.4), properties: { id: 'ABC', name: 'Example peak', height_m: 1969, cam: 'aaaa1111bbbb' } }],
}

function crawled(...props: Partial<CrawledWebcamProperties>[]): CrawledWebcamCollection {
  return {
    type: 'FeatureCollection',
    features: props.map((p, i) => ({
      type: 'Feature',
      geometry: point(8 + i, 46),
      properties: { id: `c${i}`, name: `Camera ${i}`, kind: 'page', cam: null, image: null, page: `https://cam${i}.example.ch/`, host: `cam${i}.example.ch`, ...p },
    })),
  }
}

describe('mergeWebcams', () => {
  it('shows both sources, MeteoSwiss first, without a crawled Roundshot MeteoSwiss has already', () => {
    const merged = mergeWebcams(
      meteo,
      crawled({ kind: 'roundshot', cam: 'aaaa1111bbbb' }, { kind: 'image', image: 'https://cam1.example.ch/now.jpg' }, { kind: 'feratel' }),
    )
    expect(merged.features.map((f) => [f.properties.source, f.properties.id])).toEqual([
      ['meteoswiss', 'ABC'],
      ['crawl', 'c1'],
      ['crawl', 'c2'],
    ])
    expect(merged.features[1].properties).toMatchObject({ image: 'https://cam1.example.ch/now.jpg', height_m: null, host: 'cam1.example.ch' })
  })

  it("gives each camera its level, MeteoSwiss's from the bundle too; none with an older bundle", () => {
    const { features } = crawled({ level: 9, rank: 4 })
    const levels = (c: CrawledWebcamCollection) => mergeWebcams(meteo, c).features.map((f) => [f.properties.level, f.properties.rank])
    expect(levels({ type: 'FeatureCollection', features, meteoswiss: { ABC: [6, 0] } })).toEqual([[6, 0], [9, 4]])
    expect(levels(crawled({}))).toEqual([[undefined, undefined], [undefined, undefined]])
  })

  it('takes either source alone', () => {
    expect(mergeWebcams(null, crawled({})).features).toHaveLength(1)
    expect(mergeWebcams(meteo, null).features).toHaveLength(1)
  })

  it('tells a camera with a picture from a link', () => {
    const [panorama, image, link] = mergeWebcams(
      null,
      crawled({ kind: 'roundshot', cam: 'cccc2222dddd' }, { kind: 'image', image: 'https://x.example.ch/a.jpg' }, { kind: 'youtube' }),
    ).features.map((f) => f.properties)
    expect([hasPicture(panorama), hasPicture(image), hasPicture(link)]).toEqual([true, true, false])
  })
})
