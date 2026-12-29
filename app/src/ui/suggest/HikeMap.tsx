// A hike's picture, for its card: swisstopo's National Map around it (in winter colours for a winter trail), its line on top. On a
// wide screen until it's there in 3D (use3d.ts); on a phone always: too small for 3D to be read, and it saves the download. Where in
// Switzerland it is, in the corner.
// Its credit is the map's own © (ui/map/mapCredits.ts), which always names swisstopo

import type { StageSummary } from '../../data_providers/swissmobility/api'
import { toLv95 } from '../../data_providers/swisstopo/geo'
import { wayPoints, type StageWay } from '../../data_providers/ways'
import { levelColor, WINTER } from '../shared/levels'
import { sheetLayout } from '../shared/useSheet'
import { MiniMap } from './MiniMap'

/** px: twice their size in the cards, about */
export const SIZES = { wide: [720, 405], phone: [360, 400] } as const
/** Metres across, at least: closer the map has little to tell */
const LEAST_M = 3000
/** Around the line; more where the card may cut the picture: above and below a wide one, at the sides on a phone */
const ROOM = { wide: 1.25, phone: 1.5 }
const ROOM_UP = { wide: 1.8, phone: 1.35 }

export function HikeMap({ hike, way, view }: { hike: StageSummary; way: StageWay | undefined; view: string | undefined }) {
  const at = sheetLayout() ? 'phone' : 'wide'
  const [W, H] = SIZES[at]
  const line = way ? wayPoints(way).map((p) => p.at) : []
  const [w, s, e, n] = hike.bbox
  const points = line.length ? line : [toLv95([w, s]), toLv95([e, n])]
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const across = Math.max((x1 - x0) * ROOM[at], ((y1 - y0) * ROOM_UP[at] * W) / H, LEAST_M)
  const m = across / W // metres a pixel
  const left = (x0 + x1) / 2 - across / 2
  const top = (y0 + y1) / 2 + (m * H) / 2
  const box = [left, top - m * H, left + across, top].map(Math.round).join(',')
  const layer = WINTER.includes(hike.level) ? 'ch.swisstopo.pixelkarte-farbe-winter' : 'ch.swisstopo.pixelkarte-farbe'
  const src = `https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${layer}&STYLES=&CRS=EPSG:2056&BBOX=${box}&WIDTH=${W}&HEIGHT=${H}&FORMAT=image/jpeg`
  const path = line.map(([x, y]) => `${((x - left) / m).toFixed(1)},${((top - y) / m).toFixed(1)}`).join(' ')
  return (
    <span className="hike-map" aria-hidden="true">
      <img src={src} alt="" loading="lazy" onError={(ev) => (ev.currentTarget.style.visibility = 'hidden')} />
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <polyline points={path} stroke="#fff" strokeWidth="15" />
        <polyline points={path} stroke={levelColor(hike.level)} strokeWidth="9" />
      </svg>
      {view && <img className="hike-view" src={view} alt="" />}
      <MiniMap hike={hike} />
    </span>
  )
}
