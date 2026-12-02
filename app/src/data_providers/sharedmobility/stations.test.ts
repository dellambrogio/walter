import { describe, expect, it } from 'vitest'
import { mobilityStations } from './stations'

describe('mobilityStations', () => {
  it("keeps Mobility's stations as points", () => {
    const file = {
      data: {
        stations: [
          { station_id: 'mobility:80353', name: 'Aarau Aarenau', lat: 47.4006, lon: 8.04796, provider_id: 'mobility' },
          { station_id: 'publibike:1', name: 'Bern Bahnhof', lat: 46.95, lon: 7.44, provider_id: 'publibike' },
        ],
      },
    }
    expect(mobilityStations(file).features).toEqual([
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [8.04796, 47.4006] },
        properties: { id: 'mobility:80353', name: 'Aarau Aarenau' },
      },
    ])
  })
})
