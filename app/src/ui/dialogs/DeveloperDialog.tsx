import { ArrowUpRight } from 'lucide-react'
import { useEffect } from 'react'
import { APP_VERSION, BUILD_COMMIT, REPO } from '../../storage/version'
import { CalendarIcon, ClockIcon, LayersIcon, SunIcon } from '../dock/icons'
import { CloseIcon } from '../shared/CloseIcon'
import { todayIso } from '../shared/dates'

/** The interface in small: the dock */
const DockArt = () => (
  <span className="dev-art dev-art-dock" aria-hidden="true">
    <span className="dev-dock">
      <CalendarIcon day={todayIso()} />
      <ClockIcon />
      <SunIcon />
      <LayersIcon />
    </span>
  </span>
)

/** The map in small: contours, a lake, a hiking trail, a route with its number, a peak. Pale in the dark look too, as the map is */
const MapArt = () => (
  <svg className="dev-art" viewBox="0 0 180 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <rect width="180" height="100" fill="#eef0ea" />
    <g stroke="#c9b9a0" strokeWidth="0.9">
      <path d="M122 25c7-6 18-5 21 2s-4 14-12 14-15-10-9-16z" />
      <path d="M113 20c11-12 32-11 39 1s-5 28-21 29-29-18-18-30z" />
      <path d="M103 14c16-19 48-17 58 2s-7 42-31 43-43-26-27-45z" />
      <path d="M92 6C98-2 108-8 120-10M166-4c14 14 12 34 0 50s-34 24-52 20-32-22-32-38 4-26 10-34" />
      <path d="M180 58c-14 16-38 24-62 22S76 62 71 44 72 10 78-2" />
    </g>
    <path d="M-4 72c14-8 30-6 42 2s26 10 30 18-6 12-16 14H-4z" fill="#b5d9ee" stroke="#7fb4d3" />
    <path d="M-4 24c20 2 28 14 44 14s22-14 40-16 26 14 38 12 14-6 14-6" stroke="#8a6d00" strokeWidth="3.4" />
    <path d="M-4 24c20 2 28 14 44 14s22-14 40-16 26 14 38 12 14-6 14-6" stroke="#f5c400" strokeWidth="2.2" />
    <path d="M70 104c4-16 14-20 28-22s22-10 38-10 26 6 48-4" stroke="#fff" strokeWidth="6" />
    <path d="M70 104c4-16 14-20 28-22s22-10 38-10 26 6 48-4" stroke="#d0342c" strokeWidth="3.4" />
    <rect x="106" y="69" width="17" height="14" rx="3" fill="#d0342c" stroke="#fff" strokeWidth="1.5" />
    <text x="114.5" y="79.4" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="system-ui, sans-serif" fill="#fff">1</text>
    <path d="M132 23l5.5 9h-11z" fill="#3a3a38" stroke="#fff" strokeWidth="1.2" />
  </svg>
)

/** The source in small: a few lines of code, as bars in an editor's colours. Dark in both looks */
const CODE: [x: number, width: number, colour: string][][] = [
  [[0, 22, '#e2696c'], [26, 34, '#f0efec'], [64, 10, '#8b8a85']],
  [[10, 18, '#e2696c'], [32, 26, '#7db7ea'], [62, 30, '#a5cf8a']],
  [[10, 30, '#f2c14e'], [44, 20, '#f0efec']],
  [[20, 24, '#7db7ea'], [48, 38, '#a5cf8a']],
  [[20, 40, '#f0efec'], [64, 16, '#f2c14e']],
  [[10, 14, '#8b8a85']],
  [[0, 8, '#8b8a85']],
]
const CodeArt = () => (
  <svg className="dev-art" viewBox="0 0 180 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="180" height="100" fill="#22252b" />
    {CODE.map((bars, line) => (
      <g key={line} transform={`translate(0 ${14 + line * 11})`}>
        <rect x="32" width="5" height="4" rx="2" fill="#4a4e57" />
        {bars.map(([x, width, colour]) => <rect key={x} x={48 + x} width={width} height="4" rx="2" fill={colour} />)}
      </g>
    ))}
  </svg>
)

// The pages in a new tab: main.tsx reads the # only when the page loads
const LINKS = [
  { name: 'User interface', url: `${import.meta.env.BASE_URL}#ui`, about: 'Every panel, button and dialog, live', Art: DockArt },
  { name: 'Cartography', url: `${import.meta.env.BASE_URL}#cartography`, about: 'Every symbol, line and area on the map', Art: MapArt },
  { name: 'Source code', url: REPO, about: 'The app and its data scripts, on GitHub', Art: CodeArt },
]

/** For who works on Walter, or is curious how it's made: its source code and the pages that show its elements */
export function DeveloperDialog({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return (
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="dialog about developer" role="dialog" aria-modal="true" aria-label="Developer">
        <header>
          <h2>Developer</h2>
          <button className="close pill" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>
        <p className="muted">How Walter is made, for who works on it or is curious.</p>
        <ul className="dev-links">
          {LINKS.map(({ name, url, about, Art }) => (
            <li key={name}>
              <a href={url} target="_blank" rel="noreferrer">
                <Art />
                <span className="dev-text">
                  <strong>{name}</strong>
                  <span className="muted">{about}</span>
                </span>
                <ArrowUpRight className="dev-out" size={16} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <p className="muted dev-version">
          Version {APP_VERSION}
          {BUILD_COMMIT && (
            <>
              {' '}·{' '}
              <a href={`${REPO}/commit/${BUILD_COMMIT}`} target="_blank" rel="noreferrer">
                {BUILD_COMMIT}
              </a>
            </>
          )}
        </p>
      </section>
    </div>
  )
}
