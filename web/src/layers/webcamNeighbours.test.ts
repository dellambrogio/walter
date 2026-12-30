import { describe, expect, it } from 'vitest'
import { closestTo, neighbours, placeOf } from './webcamNeighbours'
import type { Webcam, WebcamMapCollection } from './webcams'

function cams(...list: [id: string, lon: number, lat: number, p?: Partial<Webcam>][]): WebcamMapCollection {
  return {
    type: 'FeatureCollection',
    features: list.map(([id, lon, lat, p]) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lon, lat] },
      properties: { source: 'crawl', id, name: id, height_m: null, cam: null, image: `https://${id}.example.ch/a.jpg`, page: null, host: null, ...p },
    })),
  }
}
const around = (all: WebcamMapCollection) => {
  const n = neighbours(all, all.features[0].properties)
  return [n.north, n.east, n.south, n.west].map((x) => x?.webcam.id ?? null)
}

describe('neighbours', () => {
  it('gives the closest camera each way', () => {
    const all = cams(['here', 8, 46], ['n-far', 8, 46.5], ['n', 8.01, 46.1], ['e', 8.2, 46.01], ['s', 7.99, 45.9], ['w', 7.8, 45.99])
    expect(around(all)).toEqual(['n', 'e', 's', 'w'])
    expect(neighbours(all, all.features[0].properties).north?.distance_m).toBeCloseTo(11_159, -2)
  })

  it('measures on the ground: a degree east is shorter than one north', () => {
    expect(around(cams(['here', 8, 46], ['ne', 8.12, 46.1]))).toEqual(['ne', null, null, null])
  })

  it('leaves out a camera without a picture, the same picture elsewhere, and one on the same spot', () => {
    const all = cams(['here', 8, 46], ['link', 8, 46.1, { image: null }], ['twin', 8, 46.2, { image: 'https://here.example.ch/a.jpg' }], ['spot', 8, 46])
    expect(around(all)).toEqual([null, null, null, null])
  })

  it('tells two sources apart, and a camera no longer there has no place', () => {
    const all = cams(['a', 8, 46], ['a', 8, 46.1, { source: 'meteoswiss', cam: 'abcd', image: null }])
    expect(neighbours(all, all.features[0].properties).north?.webcam.source).toBe('meteoswiss')
    expect(placeOf(all, { ...all.features[0].properties, id: 'gone' })).toBeNull()
  })
})

it('finds the camera with a picture closest to a place', () => {
  const all = cams(['link', 8, 46, { image: null }], ['a', 8.1, 46], ['b', 8, 46.09])
  expect(closestTo(all, [8, 46])?.id).toBe('a') // on the ground: 0.1° east is shorter than 0.09° north
  expect(closestTo(cams(['link', 8, 46, { image: null }]), [8, 46])).toBeNull()
})
