import { expect, it } from 'vitest'
import type { RideAlong } from '../../data_providers/openstreetmap/api'
import { formatShareText } from '../shared/share'
import { rideStrips } from './rideShare'

const ride: RideAlong = {
  line: [], profile: { step_m: 100, elevations: [500, 520, 510, 500] },
  surface: { paved: 6, unpaved: 2, transport: 3 }, ways: [['paved', 2], ['transport', 1], ['unpaved', 1]],
  traffic: { km: { small: 4, busy: 4, transport: 3 }, runs: [['small', 2], ['transport', 1], ['busy', 1]] },
}

it('gives the shared picture the surface and the traffic along the way', () => {
  const [surface, traffic] = rideStrips('cycling', ride)
  expect(surface.runs).toEqual([['#0a78e6', 2], ['#5b5a55', 1], ['#85bcf3', 1]])
  expect(traffic.parts.map((p) => p.text)).toEqual(['Small roads 50 %', 'Busy 50 %', 'By bus, train or lift 3 km'])
  expect(rideStrips('cycling', { ...ride, traffic: undefined })).toHaveLength(1)
})

it('says them in the text too, and the stages of a long route instead of its hours', () => {
  expect(formatShareText({ title: '6 Graubünden-Route', km: 155, stages: 7, strips: rideStrips('cycling', ride) })).toBe(
    '6 Graubünden-Route\n155 km · 7 stages\nSurface: Paved 75 %, Unpaved 25 %, By bus, train or lift 3 km\nTraffic: Small roads 50 %, Busy 50 %, By bus, train or lift 3 km',
  )
})
