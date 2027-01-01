// A hike's picture, for its card: swisstopo's National Map around it (in winter colours for a winter trail), its line on top.
// Its credit is the map's own © (ui/map/mapCredits.ts), which always names swisstopo

import { toLv95, type LonLat } from '../../data_providers/swisstopo/geo'
import { wayPoints, type StageWay } from '../../data_providers/ways'
import { WINTER } from '../shared/levels'
import { rideOf } from '../rides/rideText'
import { outingColor, type Outing } from './outing'

/** px: twice its size in a card, about */
const [W, H] = [720, 360]
/** Metres across, at least: closer the map has little to tell */
const LEAST_M = 3000
/** Around the line, across and up */
const ROOM = 1.25
const ROOM_UP = 1.8

/** pieces: a ride's or ski trail's own line, once loaded (a network has several), in place of the rough way; view: its picture in 3D (use3d.ts), over the map; flat: the map all the same; waiting: it's being made */
export function HikeMap({ hike, way, pieces, view, flat = false, waiting = false }: { hike: Outing; way: StageWay | undefined; pieces?: LonLat[][]; view?: string; flat?: boolean; waiting?: boolean }) {
  const lines = pieces ? pieces.map((piece) => piece.map(toLv95)) : way && (!hike.sport || rideOf(hike.id)) ? [wayPoints(way).map((p) => p.at)] : []
  const [w, s, e, n] = hike.bbox
  // a sport's by its box, so the map isn't asked for twice as its line comes
  const points = !hike.sport && lines.length ? lines[0] : [toLv95([w, s]), toLv95([e, n])]
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const across = Math.max((x1 - x0) * ROOM, ((y1 - y0) * ROOM_UP * W) / H, LEAST_M)
  const m = across / W // metres a pixel
  const left = (x0 + x1) / 2 - across / 2
  const top = (y0 + y1) / 2 + (m * H) / 2
  const box = [left, top - m * H, left + across, top].map(Math.round).join(',')
  const layer = WINTER.includes(hike.level) ? 'ch.swisstopo.pixelkarte-farbe-winter' : 'ch.swisstopo.pixelkarte-farbe'
  const src = `https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${layer}&STYLES=&CRS=EPSG:2056&BBOX=${box}&WIDTH=${W}&HEIGHT=${H}&FORMAT=image/jpeg`
  const d = lines.map((line) => `M${line.map(([x, y]) => `${((x - left) / m).toFixed(1)},${((top - y) / m).toFixed(1)}`).join('L')}`).join('')
  return (
    <span className="hike-map" aria-hidden="true">
      <img src={src} alt="" loading="lazy" onError={(ev) => (ev.currentTarget.style.visibility = 'hidden')} />
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} stroke="#fff" strokeWidth="15" />
        <path d={d} stroke={outingColor(hike)} strokeWidth="9" />
      </svg>
      {/* hidden, not taken out: its address may be gone by now (use3d.ts) */}
      {view && <img className="hike-view" src={view} alt="" hidden={flat} />}
      {waiting && <span className="hike-waiting"><span className="spinner" /></span>}
    </span>
  )
}
