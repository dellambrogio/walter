// The track of one public transport trip, from Open Journey Planner 2.0 on opentransportdata.swiss, asked by
// the browser: the same trip as transport.opendata.ch found (same stops, same times), with each leg's line
// along the rails or road ("leg projection"). Only stop ids and the trip's times are sent.
// Needs a free API key (README, Configuration), baked into the build; without one there is no track.

import type { Trip } from '../sbb/types'
import type { TrackLeg, TripTrack } from './types'
import { track } from '../../ui/shared/activity'

const API = 'https://api.opentransportdata.swiss/ojp20'
const KEY: string = __OJP_KEY__
const OJP = 'http://www.vdv.de/ojp'
const SIRI = 'http://www.siri.org.uk/siri'
const RESULTS = 3 // the trip asked for is usually the first; a few more in case the planner prefers another
const CACHE_MAX = 20

export const hasTrackKey = () => KEY !== ''

const cache = new Map<string, Promise<TripTrack | null>>()

/** The track of `trip`, from stop `fromId` to stop `toId` (timetable ids); null if OJP has no such trip */
export function fetchTripTrack(trip: Trip, fromId: string, toId: string, signal?: AbortSignal): Promise<TripTrack | null> {
  const key = `${fromId}/${toId}/${trip.depart}/${trip.arrive}`
  const hit = cache.get(key)
  if (hit) return hit
  const body = track('Trip line', request(fromId, toId, trip.depart, signal)).then((xml) => {
    const trips = parseTrips(new DOMParser().parseFromString(xml, 'application/xml'))
    const match = pickTrip(trips, trip)
    return match ? toGeoJson(match.legs) : null
  })
  cache.set(key, body)
  body.catch(() => cache.delete(key))
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!)
  return body
}

async function request(fromId: string, toId: string, depart: string, signal?: AbortSignal): Promise<string> {
  if (!KEY) throw new Error('No opentransportdata.swiss key')
  const r = await fetch(API, {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/xml' },
    body: tripRequest(fromId, toId, depart),
    signal,
  })
  if (!r.ok) throw new Error(`opentransportdata.swiss: ${r.status}`)
  return r.text()
}

const xml = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** A trip request leaving `fromId` at `depart` (ISO with offset) for `toId`, with the legs' tracks */
export function tripRequest(fromId: string, toId: string, depart: string): string {
  const now = new Date().toISOString()
  const place = (id: string) => `<PlaceRef><StopPlaceRef>${xml(id)}</StopPlaceRef><Name><Text>${xml(id)}</Text></Name></PlaceRef>`
  return `<?xml version="1.0" encoding="UTF-8"?>
<OJP xmlns="${OJP}" xmlns:siri="${SIRI}" version="2.0">
  <OJPRequest><siri:ServiceRequest>
    <siri:RequestTimestamp>${now}</siri:RequestTimestamp>
    <siri:RequestorRef>walter</siri:RequestorRef>
    <OJPTripRequest>
      <siri:RequestTimestamp>${now}</siri:RequestTimestamp>
      <Origin>${place(fromId)}<DepArrTime>${xml(depart)}</DepArrTime></Origin>
      <Destination>${place(toId)}</Destination>
      <Params>
        <NumberOfResults>${RESULTS}</NumberOfResults>
        <IncludeLegProjection>true</IncludeLegProjection>
        <IncludeIntermediateStops>false</IncludeIntermediateStops>
      </Params>
    </OJPTripRequest>
  </siri:ServiceRequest></OJPRequest>
</OJP>`
}

export type OjpTrip = { start: string; end: string; legs: TrackLeg[] }

const child = (el: Element, ns: string, name: string) => Array.from(el.children).find((c) => c.namespaceURI === ns && c.localName === name) ?? null
const text = (el: Element | null, ns: string, ...path: string[]) => {
  for (const name of path) el = el && child(el, ns, name)
  return el?.textContent?.trim() || null
}

/** The trips of an OJP trip response, with each leg's track (legs without one are left out) */
export function parseTrips(doc: Document): OjpTrip[] {
  return Array.from(doc.getElementsByTagNameNS(OJP, 'Trip')).map((trip) => {
    const legs: TrackLeg[] = []
    let previous: TrackLeg | null = null // the leg just before, if it has a track
    for (const leg of Array.from(trip.children).filter((c) => c.localName === 'Leg')) {
      const timed = child(leg, OJP, 'TimedLeg')
      const transfer = child(leg, OJP, 'TransferLeg')
      const body = timed ?? transfer ?? child(leg, OJP, 'ContinuousLeg')
      const last = previous
      previous = null
      if (!body) continue
      // Staying on board while the vehicle changes its line number: no change there (and no track for it)
      const type = transfer && text(transfer, OJP, 'TransferType')
      if ((type === 'remainInVehicle' || type === 'changeWithinVehicle') && last?.kind === 'pt') last.stay = true
      const coordinates: [number, number][] = []
      const track = child(body, OJP, 'LegTrack') // not the walks' PathGuidance, which repeats it in pieces
      for (const p of track ? Array.from(track.getElementsByTagNameNS(OJP, 'Position')) : []) {
        const lon = Number(text(p, SIRI, 'Longitude'))
        const lat = Number(text(p, SIRI, 'Latitude'))
        if (Number.isFinite(lon) && Number.isFinite(lat)) coordinates.push([lon, lat])
      }
      if (coordinates.length < 2) continue
      const service = timed && child(timed, OJP, 'Service')
      previous = {
        kind: timed ? 'pt' : 'walk',
        mode: service ? text(service, OJP, 'Mode', 'PtMode') : null,
        line: service ? (text(service, OJP, 'PublishedServiceName', 'Text') ?? text(service, OJP, 'PublicCode')) : null,
        to: timed ? text(timed, OJP, 'LegAlight', 'StopPointName', 'Text') : null,
        coordinates,
      }
      legs.push(previous)
    }
    return { start: text(trip, OJP, 'StartTime') ?? '', end: text(trip, OJP, 'EndTime') ?? '', legs }
  })
}

/** The OJP trip that is `trip`: the same departure and arrival; else the same departure */
export function pickTrip(trips: OjpTrip[], trip: Trip): OjpTrip | null {
  const at = (iso: string) => Date.parse(iso)
  const withLegs = trips.filter((t) => t.legs.length)
  return (
    withLegs.find((t) => at(t.start) === at(trip.depart) && at(t.end) === at(trip.arrive)) ??
    withLegs.find((t) => at(t.start) === at(trip.depart)) ??
    null
  )
}

/** The legs as lines, then a point where each vehicle but the last is left for the next one (not where it runs on) */
export function toGeoJson(legs: TrackLeg[]): TripTrack {
  const lines: TripTrack['features'] = legs.map(({ coordinates, kind, mode, line, to }) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates }, properties: { kind, mode, line, to } }))
  const rides = legs.filter((l) => l.kind === 'pt')
  const changes: TripTrack['features'] = rides.slice(0, -1).filter((l) => !l.stay).map((l) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: l.coordinates[l.coordinates.length - 1] },
    properties: { kind: 'change', mode: null, line: null, to: l.to },
  }))
  return { type: 'FeatureCollection', features: [...lines, ...changes] }
}
