// The dock's icons and the layers' (the Layers drawer's rows, the Activities editor's list): app-style, a white glyph
// on a coloured rounded square.

import type { ReactNode } from 'react'
import { FAMILIES, type Glyph } from '../../layers/signs'

const weekday = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'short' })
const dayOfMonth = (iso: string) => new Date(`${iso}T12:00`).getDate()


// App-style icons: a white glyph on a coloured rounded square
const Icon = ({ bg, children }: { bg: string; children: ReactNode }) => (
  <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill={bg} />
    <g fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </g>
  </svg>
)
/** A tear-off calendar page showing the chosen day (weekday and day of the month), or blank before one is chosen */
export function CalendarIcon({ day }: { day: string }) {
  const text = { textAnchor: 'middle', fontWeight: 700, fontFamily: 'system-ui, sans-serif' } as const
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#fff" stroke="#d8d6d0" />
      <path d="M0 8a8 8 0 0 1 8-8h16a8 8 0 0 1 8 8v3H0z" fill="#e5322d" />
      {day && (
        <text x="16" y="8.6" fontSize="7" fill="#fff" {...text}>
          {weekday(day).toUpperCase()}
        </text>
      )}
      {day && (
        <text x="16" y="27" fontSize="15" fill="#1a1a1a" {...text}>
          {dayOfMonth(day)}
        </text>
      )}
      {!day && (
        <g fill="#c9c7c0">
          {[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={6 + c * 5.5} y={14 + r * 5} width="3.5" height="3" rx="0.8" />))}
        </g>
      )}
    </svg>
  )
}
/** The Swiss railway clock: a white face, black bars for the hours (thin ones for the minutes), black bar hands at
 *  the hour picked for the map's light (minutes since midnight, 10:10 with none) and the red second hand with its
 *  disc, on 12 */
export function ClockIcon({ time = null }: { time?: number | null }) {
  const minutes = time ?? 10 * 60 + 10
  const hourAngle = ((minutes / 60) % 12) * 30
  const minuteAngle = (minutes % 60) * 6
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#fff" stroke="#d8d6d0" />
      <circle cx="16" cy="16" r="13.6" fill="#fff" stroke="#1a1a1a" strokeWidth="0.9" />
      {Array.from({ length: 60 }, (_, i) =>
        i % 5 === 0 ? (
          <rect key={i} x="15.35" y="3.4" width="1.3" height="3.6" fill="#1a1a1a" transform={`rotate(${i * 6} 16 16)`} />
        ) : (
          <rect key={i} x="15.8" y="3.4" width="0.4" height="1.1" fill="#1a1a1a" transform={`rotate(${i * 6} 16 16)`} />
        ),
      )}
      <path d="M15.1 19.2h1.8l-.25-11.6h-1.3z" fill="#1a1a1a" transform={`rotate(${hourAngle} 16 16)`} />
      <path d="M15.3 19.6h1.4l-.2-15.6h-1z" fill="#1a1a1a" transform={`rotate(${minuteAngle} 16 16)`} />
      <g fill="#e5322d">
        <rect x="15.7" y="9" width="0.6" height="11" />
        <circle cx="16" cy="8.6" r="2" />
      </g>
    </svg>
  )
}
/** Fog: a sunny peak above a sea of fog, on the weather's sky blue */
export function FogIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#2f86dc" />
      <circle cx="22" cy="9" r="3.5" fill="#ffcc33" />
      <path d="M5 21l7-10 4 5 3-3 8 8z" fill="#cfe3f7" />
      <path d="M3 20.5c3-1.6 5 1.6 8 0s5 1.6 8 0 5 1.6 8 0 3.5.8 3.5.8V27H3z" fill="#fff" />
      <path d="M3 24.5c3-1.4 5 1.4 8 0s5 1.4 8 0 5 1.4 8 0" stroke="#d6e4f2" strokeWidth="1.2" fill="none" />
    </svg>
  )
}
/** Avalanches: a snow slope breaking off under a peak, on the bulletin's orange (considerable) */
export function AvalancheIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#ff9900" />
      <path d="M4 26 15 7l13 19z" fill="#fff" />
      <path d="M9.5 17.5 19 14l3.2 5.5-9 3.5z" fill="#ffd9a0" />
      <path d="M9.5 17.5 19 14" stroke="#7a4300" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="11" cy="23" r="1.3" fill="#7a4300" />
      <circle cx="15" cy="24.2" r="1" fill="#7a4300" />
    </svg>
  )
}
/** Snow depth: a snow gauge in a drift, on the blue of the dots on the map */
export function SnowIcon() {
  const blue = '#2c62b8'
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={blue} />
      <rect x="14.5" y="5" width="3" height="19" rx="0.8" fill="#fff" />
      <path d="M17.5 9h2.5M17.5 13h2.5M17.5 17h2.5" stroke="#fff" strokeWidth="1.3" />
      <path d="M3 27v-5c4-3.5 8-4.5 13-4s9 2.2 13 4.5V27z" fill="#e8f3fc" />
      <path d="M3 22c4-3.5 8-4.5 13-4s9 2.2 13 4.5" stroke="#fff" strokeWidth="1.2" fill="none" />
    </svg>
  )
}
/** Fresh snow: a snowflake falling on a drift, on a lighter blue than the snow depth's */
export function FreshSnowIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#3a86c8" />
      <path d="M16 4v14M9.9 7.5l12.2 7M9.9 14.5l12.2-7M14 5l2 2 2-2M14 17l2-2 2 2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <path d="M3 27v-3c4-2.5 8-3.2 13-2.8s9 1.4 13 2.8v3z" fill="#e8f3fc" />
    </svg>
  )
}
/** Layers: three sheets stacked, the top one filled, on teal */
export function LayersIcon() {
  return (
    <Icon bg="#1f8a8a">
      <path d="M16 6 26 11.5 16 17 6 11.5z" fill="#fff" />
      <path d="M6 16.5 16 22l10-5.5M6 21.5 16 27l10-5.5" />
    </Icon>
  )
}
/** More layers: an arrow up and out, on grey: a way on, not a layer */
export function MoreLayersIcon() {
  return (
    <Icon bg="#8a8a86">
      <path d="M10 22 22 10M12.5 10H22v9.5" />
    </Icon>
  )
}
/** Map view: four arrows, moving the map, on slate */
export function MapViewIcon() {
  return (
    <Icon bg="#5b6b7a">
      <path d="M16 6v20M6 16h20M12.8 9.2 16 6l3.2 3.2M12.8 22.8 16 26l3.2-3.2M9.2 12.8 6 16l3.2 3.2M22.8 12.8 26 16l-3.2 3.2" />
    </Icon>
  )
}

/** Shadow: a sunlit mountain, the side away from the sun and the ground behind it in shade */
export function ShadowIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#9ec5e8" />
      <circle cx="8" cy="8" r="3.5" fill="#ffcc33" />
      <path d="M3 26 15 10l12 16z" fill="#e9d8b4" />
      <path d="M15 10l12 16H15z" fill="#5a6478" />
    </svg>
  )
}

export function BuildingsIcon() {
  // two blocks standing up, lit from the left: the 3D buildings' switch
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#e8ecef" />
      <path d="M6 26V14l6-3 6 3v12z" fill="#c9c2b8" />
      <path d="M12 11l6 3v12h-6z" fill="#8f877c" />
      <path d="M16 26V9l5-3 5 3v17z" fill="#d8d2c9" />
      <path d="M21 6l5 3v17h-5z" fill="#9d958a" />
    </svg>
  )
}

export function SunIcon() {
  // a plain sky, no gradient: a gradient's url(#id) fill drew nothing in some views of the page
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#2b88dc" />
      <circle cx="13" cy="13" r="5" fill="#ffcc33" />
      <path d="M11 24h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.5A3.3 3.3 0 0 0 11 24z" fill="#fff" />
    </svg>
  )
}
/** Hiking trails: one big yellow trail sign on dark grey, after the Schweizer Wanderwege signpost. */
export function TrailIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#4a4a48" />
      <path d="M3 9.5H22.5L29 16l-6.5 6.5H3Z" fill="#f2d21b" />
    </svg>
  )
}
/** Closures & detours: a red dashed (closed) trail and an orange one around it, a no-entry sign on top. */
export function ClosureIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#f4f3ef" />
      <path d="M4 22 C10 22 12 12 18 12 S26 10 28 8" fill="none" stroke="#f5a800" strokeWidth="3" strokeLinecap="round" />
      <path d="M4 26 C12 26 20 24 28 18" fill="none" stroke="#e30613" strokeWidth="3" strokeDasharray="4 3" />
      <circle cx="21" cy="21" r="6" fill="#e30613" stroke="#fff" strokeWidth="1.2" />
      <rect x="17.5" y="20" width="7" height="2" rx="0.5" fill="#fff" />
    </svg>
  )
}
/** Slopes over 30°: a steep orange mountainside under a blue sky. */
export function SlopeIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#cfe4f4" />
      <path d="M0 26 L12 8 L20 16 L24 12 L32 22 V24a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8Z" fill="#8c8a83" />
      <path d="M12 8 L20 16 L16 24 L4 20Z" fill="#f08a24" />
      <path d="M12 8 L9 13.5 L12 12 L14 14Z" fill="#fff" />
    </svg>
  )
}
/** Wildlife areas: a stag's head, white on forest green. */
export function WildlifeIcon() {
  return (
    <Icon bg="#3f7d3a">
      <path d="M16 26c-2.5 0-4-3-4-6.5 0-2 1.6-3.5 4-3.5s4 1.5 4 3.5c0 3.5-1.5 6.5-4 6.5z" fill="#fff" />
      <path d="M13 16.5C10 14 8 11 8 6M8 10.5 5 9M10.5 13.5 7 14M19 16.5C22 14 24 11 24 6M24 10.5 27 9M21.5 13.5 25 14" />
    </Icon>
  )
}
/** Public transport: train, bus, boat and tram, white on the blue of Swiss transport signs, four to a square. */
export function BusIcon() {
  const blue = '#005ca9'
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={blue} />
      <path d="M16 3v26M3 16h26" stroke="#fff" strokeOpacity="0.35" strokeWidth="0.8" />
      <g fill="#fff">
        {/* train, top left */}
        <rect x="5" y="3.8" width="6.4" height="8" rx="2" />
        <rect x="6.2" y="5.2" width="4" height="2.6" rx="0.6" fill={blue} />
        <circle cx="6.9" cy="9.9" r="0.6" fill={blue} />
        <circle cx="9.5" cy="9.9" r="0.6" fill={blue} />
        <path d="M6.3 11.8l-1 1.6M10.1 11.8l1 1.6" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" />
        {/* bus, top right */}
        <rect x="20.3" y="4" width="7.4" height="8.2" rx="1.4" />
        <rect x="21.3" y="5.2" width="5.4" height="3" rx="0.5" fill={blue} />
        <circle cx="22" cy="10.3" r="0.6" fill={blue} />
        <circle cx="26" cy="10.3" r="0.6" fill={blue} />
        <rect x="20.9" y="12" width="1.5" height="1.4" rx="0.4" />
        <rect x="25.6" y="12" width="1.5" height="1.4" rx="0.4" />
        {/* boat, bottom left */}
        <path d="M3.8 23.2h11l-2 3.4H5.6z" />
        <rect x="6" y="20.6" width="6.2" height="2" rx="0.4" />
        <rect x="8.3" y="18.6" width="1.6" height="1.6" />
        <path d="M3.5 28.2q1.2-0.9 2.4 0t2.4 0 2.4 0 2.4 0 2.4 0" fill="none" stroke="#fff" strokeWidth="0.8" strokeLinecap="round" />
        {/* tram, bottom right */}
        <path d="M21.4 18.6h5.2M24 18.6v1.4" fill="none" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" />
        <rect x="20.8" y="20" width="6.4" height="7.6" rx="1.6" />
        <rect x="21.9" y="21.3" width="4.2" height="2.6" rx="0.5" fill={blue} />
        <circle cx="22.6" cy="25.8" r="0.55" fill={blue} />
        <circle cx="25.4" cy="25.8" r="0.55" fill={blue} />
      </g>
    </svg>
  )
}
/** Lifts: the cable-car logo from zebi.ch. */
export function LiftIcon() {
  return <img className="dock-icon" src={`${import.meta.env.BASE_URL}icons/lifts.jpg`} alt="" />
}
/** Car sharing: a white car on Mobility red, the colour of the stations on the map. */
export function CarIcon() {
  const red = '#eb0000'
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={red} />
      <path
        d="M5 21v-4.2q0-1.6 1.6-2l3.4-.8 3.2-4.2q.8-1 2-1h5.6q1.2 0 2 1l2.8 4.2 1.2.3q1.2.4 1.2 1.8V21z"
        fill="#fff"
      />
      <path d="M14.2 11.4h2.6v3h-3.8zM18.6 11.4h2.2l2.2 3h-4.4z" fill={red} />
      <circle cx="10.5" cy="21.5" r="3" fill="#fff" stroke={red} strokeWidth="1.4" />
      <circle cx="21.5" cy="21.5" r="3" fill="#fff" stroke={red} strokeWidth="1.4" />
    </svg>
  )
}
/** Webcams: a white video camera on violet, as the cameras on the map (layers/webcams.ts) */
export function WebcamIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={FAMILIES.see} />
      <rect x="5" y="9.5" width="14.5" height="13" rx="3" fill="#fff" />
      <path d="M21 14.7l6-4.2v11l-6-4.2z" fill="#fff" />
    </svg>
  )
}
/** Draw a hike: a pencil and the line it leaves, white on the magenta of drawn hikes. */
/** My Hikes: a dotted path to a pin (the switch that shows them on the map) */
export function MyHikesIcon() {
  return (
    <Icon bg="#a8329b">
      <path d="M6 26c2-4 6-3 8-6s1-6 4-7" strokeDasharray="0.1 3.2" />
      <path d="M22 17s-4.5-3.8-4.5-7.6a4.5 4.5 0 0 1 9 0C26.5 13.2 22 17 22 17z" />
      <circle cx="22" cy="9.6" r="1.3" />
    </Icon>
  )
}

export function DrawIcon() {
  return (
    <Icon bg="#a8329b">
      <path d="M6 25c3-1 4-5 7-5s3 3 6 2" strokeDasharray="0.1 3.2" />
      <path d="M19.5 7.5l5 5L14 23l-6 1 1-6z" />
      <path d="M17 10l5 5" />
    </Icon>
  )
}
export function PinIcon() {
  return (
    <Icon bg="#a8329b">
      <path d="M16 26s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12z" />
      <circle cx="16" cy="14" r="2.3" />
    </Icon>
  )
}

export function HutIcon() {
  const brown = FAMILIES.stay
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={brown} />
      {/* snowy peaks behind, the hut in front */}
      <path d="M2 21 10 10l4 5 5-8 11 14z" fill="#fff" opacity="0.35" />
      <path d="M16 11 25 19h-2.5v7h-13v-7H7z" fill="#fff" />
      <rect x="14.2" y="21" width="3.6" height="5" fill={brown} />
    </svg>
  )
}

/** A place's glyph in white on its colour, as on the map */
export function GlyphIcon({ color, glyph }: { color: string; glyph: Glyph }) {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={color} />
      <Glyphs color={color} glyph={glyph} transform="translate(4 4)" />
    </svg>
  )
}

function Glyphs({ color, glyph, transform }: { color: string; glyph: Glyph; transform: string }) {
  return (
    <g transform={transform}>
      {glyph.fill.map((d) => <path key={d} d={d} fill="#fff" />)}
      {glyph.line?.map(({ d, width }) => <path key={d} d={d} fill="none" stroke="#fff" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />)}
      {glyph.cut?.map((d) => <path key={d} d={d} fill={color} />)}
      {glyph.over?.map((d) => <path key={d} d={d} fill="#fff" />)}
    </g>
  )
}

/** A level's tile: its line, in its colour */
export function LevelLine({ color, dashed }: { color: string; dashed?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M6 38 C16 34 14 22 24 20 S36 14 42 8" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={dashed ? '6 6' : undefined} />
    </svg>
  )
}

