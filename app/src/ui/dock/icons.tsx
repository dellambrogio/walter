// The dock's icons: app-style, a white glyph on a coloured rounded square, and the tiles' icons. The Presets editor
// shows them too.

import type { ReactNode } from 'react'
import type { Glyph } from '../../layers/places'
import type { FolderIcon } from '../presets/presets'
import { GalleryIconView } from './gallery'

const weekday = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'short' })
const dayOfMonth = (iso: string) => new Date(`${iso}T12:00`).getDate()


/** Base map: the swisstopo app icon (used with their authorization). */
export function BaseMapIcon() {
  return <img className="dock-icon" src={`${import.meta.env.BASE_URL}icons/swisstopo.png`} alt="" />
}

// App-style icons: a white glyph on a coloured rounded square
const Icon = ({ bg, children }: { bg: string; children: ReactNode }) => (
  <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill={bg} />
    <g fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </g>
  </svg>
)
/** The SchweizMobil logo mark, the red square (used with their authorization). */
export function HikerIcon() {
  return <img className="dock-icon" src={`${import.meta.env.BASE_URL}icons/schweizmobil.svg`} alt="" />
}
/** A tear-off calendar page showing the chosen day (weekday and day of the month), or blank before one is chosen;
 *  with an hour picked for the map's light (minutes since midnight), that hour under the day, as "12:00". */
export function CalendarIcon({ day, time = null }: { day: string; time?: number | null }) {
  const text = { textAnchor: 'middle', fontWeight: 700, fontFamily: 'system-ui, sans-serif' } as const
  const hour = time === null ? null : `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#fff" stroke="#d8d6d0" />
      <path d="M0 8a8 8 0 0 1 8-8h16a8 8 0 0 1 8 8v3H0z" fill="#e5322d" />
      {day && (
        <text x="16" y="8.6" fontSize="7" fill="#fff" {...text}>
          {weekday(day).toUpperCase()}
        </text>
      )}
      {day && hour === null && (
        <text x="16" y="27" fontSize="15" fill="#1a1a1a" {...text}>
          {dayOfMonth(day)}
        </text>
      )}
      {hour !== null && (
        <>
          {day && (
            <text x="16" y="21.5" fontSize="10.5" fill="#1a1a1a" {...text}>
              {dayOfMonth(day)}
            </text>
          )}
          <text x="16" y={day ? 29.5 : 24.5} fontSize={day ? 7 : 9} fill="#c2410c" {...text}>
            {hour}
          </text>
        </>
      )}
      {!day && hour === null && (
        <g fill="#c9c7c0">
          {[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={6 + c * 5.5} y={14 + r * 5} width="3.5" height="3" rx="0.8" />))}
        </g>
      )}
    </svg>
  )
}
/** The app menu: a hamburger, white on grey, for the rarely used. */
export function MenuIcon() {
  return (
    <Icon bg="#6b6a66">
      <path d="M9 10.5h14M9 16h14M9 21.5h14" />
    </Icon>
  )
}
/** Presets: three layers stacked, white on grey (a preset is a set of layers) */
export function PresetsIcon() {
  return (
    <Icon bg="#6b6a66">
      <path d="M16 7l9 4.5-9 4.5-9-4.5z" />
      <path d="M7 16l9 4.5 9-4.5" />
      <path d="M7 20.5l9 4.5 9-4.5" />
    </Icon>
  )
}
export function InfoIcon() {
  return (
    <Icon bg="#6b6a66">
      <circle cx="16" cy="16" r="9" />
      <path d="M16 15v6" />
      <circle cx="16" cy="11" r="0.6" fill="#fff" />
    </Icon>
  )
}
export function GearIcon() {
  return (
    <Icon bg="#6b6a66">
      <circle cx="16" cy="16" r="3.6" />
      <path d="M16 6.5v3M16 22.5v3M6.5 16h3M22.5 16h3M9.3 9.3l2.1 2.1M20.6 20.6l2.1 2.1M9.3 22.7l2.1-2.1M20.6 11.4l2.1-2.1" />
      <circle cx="16" cy="16" r="7" />
    </Icon>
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

export function SunIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="dock-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3aa0ef" />
          <stop offset="1" stopColor="#1f6fc9" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#dock-sky)" />
      <circle cx="13" cy="13" r="5" fill="#ffcc33" />
      <path d="M11 24h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.5A3.3 3.3 0 0 0 11 24z" fill="#fff" />
    </svg>
  )
}
/** The Hiking trails group: a Swiss trail signpost (two yellow arrows on a grey pole, the red-white-red band of
 *  a mountain trail below them) against a sky over green hills. */
export function SignpostIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="dock-trail-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7cc0ef" />
          <stop offset="1" stopColor="#bfe2f7" />
        </linearGradient>
        <clipPath id="dock-trail-clip">
          <rect width="32" height="32" rx="8" />
        </clipPath>
      </defs>
      <g clipPath="url(#dock-trail-clip)">
        <rect width="32" height="32" fill="url(#dock-trail-sky)" />
        <path d="M0 25 Q8 19 16 23 T32 21 V32 H0Z" fill="#4f9a3f" />
        <rect x="14.6" y="5" width="2.8" height="24" rx="0.8" fill="#8d8b85" />
        <rect x="14.6" y="20" width="2.8" height="1.4" fill="#fff" />
        <rect x="14.6" y="18.6" width="2.8" height="1.4" fill="#e30613" />
        <rect x="14.6" y="21.4" width="2.8" height="1.4" fill="#e30613" />
        <path d="M17.4 6.5H25.5L29 9.5 25.5 12.5H17.4Z" fill="#f2d21b" stroke="#c9a900" strokeWidth="0.6" />
        <path d="M14.6 12.5H6.5L3 15.5 6.5 18.5H14.6Z" fill="#f2d21b" stroke="#c9a900" strokeWidth="0.6" />
      </g>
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
/** Webcams: a white camera on green, the colour of the cameras on the map. */
export function WebcamIcon() {
  const green = '#2fa36b'
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={green} />
      <rect x="5" y="11" width="22" height="14" rx="3" fill="#fff" />
      <rect x="11" y="8" width="8" height="4" rx="1" fill="#fff" />
      <circle cx="16" cy="18" r="4.6" fill={green} />
      <circle cx="16" cy="18" r="2.3" fill="#fff" />
      <circle cx="23" cy="14.2" r="1.1" fill={green} />
    </svg>
  )
}
/** Services: an app folder of what it holds: train, cable car, hut and webcam, each on its own colour. */
export function ServicesIcon() {
  const [red, blue, orange, green] = ['#eb0000', '#2f8fe0', '#e8822a', '#2fa36b']
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="dock-services" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a4a5c" />
          <stop offset="1" stopColor="#232e3a" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#dock-services)" />
      {/* train, top left */}
      <rect x="3.5" y="3.5" width="11.5" height="11.5" rx="3" fill={red} />
      <rect x="6.2" y="5.3" width="6" height="7" rx="1.8" fill="#fff" />
      <rect x="7.2" y="6.4" width="4" height="2.4" rx="0.5" fill={red} />
      <path d="M7.4 12.3l-0.9 1.4M11 12.3l0.9 1.4" stroke="#fff" strokeWidth="0.8" strokeLinecap="round" />
      {/* cable car, top right */}
      <rect x="17" y="3.5" width="11.5" height="11.5" rx="3" fill={blue} />
      <path d="M18 6.6L27.5 4.8M22.7 5.7v1.9" stroke="#fff" strokeWidth="0.8" />
      <rect x="19.6" y="7.6" width="6.2" height="5.6" rx="1.2" fill="#fff" />
      <rect x="20.5" y="8.5" width="4.4" height="2" rx="0.4" fill={blue} />
      {/* hut, bottom left */}
      <rect x="3.5" y="17" width="11.5" height="11.5" rx="3" fill={orange} />
      <path d="M5.2 24L9.25 19.6L13.3 24" fill="none" stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M6.6 23.2V26.8H11.9V23.2L9.25 20.4Z" fill="#fff" />
      <rect x="8.4" y="24.4" width="1.7" height="2.4" fill={orange} />
      {/* webcam, bottom right */}
      <rect x="17" y="17" width="11.5" height="11.5" rx="3" fill={green} />
      <circle cx="22.75" cy="21.9" r="3.1" fill="#fff" />
      <circle cx="22.75" cy="21.9" r="1.3" fill={green} />
      <path d="M20.6 26.8h4.3M22.75 25v1.8" stroke="#fff" strokeWidth="1" strokeLinecap="round" />
    </svg>
  )
}
/** My Hikes: a dashed trail to a pin, white on the magenta of my hikes. */
export function MyHikesIcon() {
  return (
    <Icon bg="#a8329b">
      <path d="M6 26c2-4 6-3 8-6s1-6 4-7" strokeDasharray="0.1 3.2" />
      <path d="M22 17s-4.5-3.8-4.5-7.6a4.5 4.5 0 0 1 9 0C26.5 13.2 22 17 22 17z" />
      <circle cx="22" cy="9.6" r="1.3" />
    </Icon>
  )
}
/** Draw a hike: a pencil and the line it leaves, white on the magenta of drawn hikes. */
export function DrawIcon() {
  return (
    <Icon bg="#a8329b">
      <path d="M6 25c3-1 4-5 7-5s3 3 6 2" strokeDasharray="0.1 3.2" />
      <path d="M19.5 7.5l5 5L14 23l-6 1 1-6z" />
      <path d="M17 10l5 5" />
    </Icon>
  )
}
/** Look at: an eye over a mountain's skyline, white on a rock brown. */
/** Panorama: a window onto mountains */
export function PanoramaIcon() {
  return (
    <Icon bg="#2e6f8a">
      <rect x="6" y="6" width="20" height="20" rx="4" />
      <path d="M7 23l6-8 4 5 3-3 5 6" />
      <circle cx="21" cy="11" r="1.8" />
    </Icon>
  )
}

export function EyeIcon() {
  return (
    <Icon bg="#8a5a2e">
      <path d="M5 14s4-6 11-6 11 6 11 6-4 6-11 6S5 14 5 14z" />
      <circle cx="16" cy="14" r="2.6" />
      <path d="M5 26l5-3.5 3 2 4.5-4 4 3 2.5-1.5L28 26" />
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
  const brown = '#9a4e22'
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
      {glyph.cut?.map((d) => <path key={d} d={d} fill={color} />)}
      {glyph.over?.map((d) => <path key={d} d={d} fill="#fff" />)}
    </g>
  )
}

/** Places: a white map pin with a mountain in it, on teal (unlike Services' folder of four) */
export function PlacesIcon() {
  return (
    <svg className="dock-icon" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="dock-places" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1fb0ac" />
          <stop offset="1" stopColor="#0b6f7a" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#dock-places)" />
      <path d="M16 4.2c-5.1 0-9 3.9-9 8.9 0 6.4 9 14.7 9 14.7s9-8.3 9-14.7c0-5-3.9-8.9-9-8.9z" fill="#fff" />
      <path d="M10.8 16.6 14.3 11.4l1.9 2.6 1.6-2 3.4 4.6z" fill="#0f8a8e" />
    </svg>
  )
}

/** A folder's icon: one of the dock's own (the hiking day's shows the day, and the light's hour), or one from the gallery */
export function FolderIconView({ icon, day = '', time = null }: { icon: FolderIcon; day?: string; time?: number | null }) {
  switch (icon) {
    case 'day': return <CalendarIcon day={day} time={time} />
    case 'base': return <BaseMapIcon />
    case 'hikes': return <HikerIcon />
    case 'trails': return <SignpostIcon />
    case 'mine': return <MyHikesIcon />
    case 'services': return <ServicesIcon />
    case 'places': return <PlacesIcon />
    default: return <GalleryIconView icon={icon} />
  }
}

/** A level's tile: its line, in its colour */
export function LevelLine({ color, dashed }: { color: string; dashed?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M6 38 C16 34 14 22 24 20 S36 14 42 8" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={dashed ? '6 6' : undefined} />
    </svg>
  )
}

