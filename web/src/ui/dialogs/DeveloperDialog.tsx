import { ArrowUpRight } from 'lucide-react'
import { useEffect } from 'react'
import { APP_VERSION, BUILD_COMMIT, REPO } from '../../storage/version'
import { CloseIcon } from '../shared/CloseIcon'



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

const LINKS = [
  { name: 'Source code', url: REPO, about: 'The app and its data scripts, on GitHub', Art: CodeArt },
]

/** For who works on Walter, or is curious how it's made: its source code */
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
