import { expect, it } from 'vitest'
import { FRESH_SNOW_MAX_AGE_MS, freshSnowStations } from './freshSnow'

const NOW = Date.parse('2026-12-25T10:35:00Z')
const station = (id: string, value: number | null, reference_ts: string) => ({
  id,
  geometry: { coordinates: [2771330, 1184799] as [number, number] },
  properties: { station_name: `Station ${id}`, value, reference_ts, altitude: '1845.00' },
})

it("keeps today's and yesterday's fresh snow, not older or missing measurements", () => {
  const features = [
    station('ARO', 27, '2026-12-25T06:00:00Z'),
    station('DRY', 0, '2026-12-25T06:00:00Z'),
    station('YES', 5, '2026-12-24T06:00:00Z'), // today's not in yet
    station('OLD', 40, new Date(NOW - FRESH_SNOW_MAX_AGE_MS - 1).toISOString()),
    station('NOD', 99999, '-'), // sent nothing
  ]
  const got = freshSnowStations({ features }, NOW).features.map((f) => [f.properties.id, f.properties.depth_cm])
  expect(got).toEqual([['ARO', 27], ['DRY', 0], ['YES', 5]])
})
