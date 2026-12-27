import { ArrowUpRight, CodeXml, LayoutGrid, Map as MapIcon } from 'lucide-react'
import { useEffect } from 'react'
import { REPO } from '../../storage/version'
import { CloseIcon } from '../shared/CloseIcon'

// In a new tab: main.tsx reads the # only when the page loads
const LINKS = [
  { name: 'Source code', url: REPO, about: 'The app and its data scripts, on GitHub', Icon: CodeXml },
  { name: 'User interface', url: `${import.meta.env.BASE_URL}#ui`, about: 'Every panel, button and dialog, live on one page', Icon: LayoutGrid },
  { name: 'Cartography', url: `${import.meta.env.BASE_URL}#cartography`, about: 'Every symbol, line and area on the map', Icon: MapIcon },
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
      <section className="dialog about" role="dialog" aria-modal="true" aria-label="Developer">
        <header>
          <h2>Developer</h2>
          <button className="close pill" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>
        <p className="muted">How Walter is made, for who works on it or is curious.</p>
        <ul className="dev-links">
          {LINKS.map(({ name, url, about, Icon }) => (
            <li key={name}>
              <a href={url} target="_blank" rel="noreferrer">
                <span className="dev-icon"><Icon size={20} aria-hidden="true" /></span>
                <span>
                  <strong>{name}</strong>
                  <span className="muted">{about}</span>
                </span>
                <ArrowUpRight className="dev-out" size={16} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
