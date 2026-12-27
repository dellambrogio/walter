import { useEffect } from 'react'
import { APP_VERSION, BUILD_COMMIT, BUILD_DATE, REPO, WHATSAPP, formatDate } from '../../storage/version'
import { CloseIcon } from '../shared/CloseIcon'

const INSPIRATION: { name: string; url?: string }[] = [
  { name: 'Lorenz Hurni', url: 'https://de.wikipedia.org/wiki/Lorenz_Hurni' },
  { name: 'Rene Sieber', url: 'https://atlasderschweiz.ch/' },
  { name: 'Raluca Nicola', url: 'https://raluca-nicola.net/' },
  { name: 'Julia Mia Stirnemann', url: 'https://www.worldmapgenerator.com/' },
  { name: 'Sandra Greulich', url: 'https://www.climbing-map.com/' },
]

type Props = {
  onClose: () => void
}

/** What Walter is, who made it and, at its end, the app's version. Its data, with its own version, is in DataDialog. */
export function AboutDialog({ onClose }: Props) {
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
      <section className="dialog about" role="dialog" aria-modal="true" aria-label="About Walter">
        <header>
          <h2>About</h2>
          <button className="close pill" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>
        <svg className="about-logo" viewBox="0 0 640 240" role="img" aria-label="Walter">
          <rect width="640" height="240" fill="#0e0e0e" />
          <g stroke="rgba(255,255,255,0.32)" strokeWidth="1.5">
            <line x1="36" y1="30" x2="36" y2="46" />
            <line x1="28" y1="38" x2="44" y2="38" />
            <line x1="604" y1="30" x2="604" y2="46" />
            <line x1="596" y1="38" x2="612" y2="38" />
          </g>
          <text x="308" y="150" textAnchor="middle" fill="#ffffff" fontFamily="Helvetica Neue, Helvetica, Inter, Arial, sans-serif" fontSize="112" fontWeight="700" letterSpacing="-5.5">Walter</text>
          <g stroke="#e2696c" strokeWidth="5.5">
            <line x1="484" y1="68" x2="484" y2="100" />
            <line x1="468" y1="84" x2="500" y2="84" />
          </g>
          <text x="32" y="210" fill="rgba(255,255,255,0.48)" fontFamily="IBM Plex Mono, ui-monospace, SFMono-Regular, monospace" fontSize="12" letterSpacing="0.8">LV95</text>
          <text x="608" y="210" textAnchor="end" fill="rgba(255,255,255,0.48)" fontFamily="IBM Plex Mono, ui-monospace, SFMono-Regular, monospace" fontSize="12" letterSpacing="0.8">HEYWALTER.CH</text>
        </svg>
        <p>
          Developed by Michele Dell'Ambrogio and Isabella Flüeler.
        </p>
        <p>
          Source code on{' '}
          <a href={REPO} target="_blank" rel="noreferrer">
            GitHub ↗
          </a>
        </p>
        <p>
          News about Walter on{' '}
          <a href={WHATSAPP} target="_blank" rel="noreferrer">
            WhatsApp ↗
          </a>
        </p>

        <h3>Thanks for the inspiration</h3>
        <ul className="about-thanks">
          {INSPIRATION.map(({ name, url }) => (
            <li key={name}>
              {url ? (
                <a href={url} target="_blank" rel="noreferrer">
                  {name} ↗
                </a>
              ) : (
                name
              )}
            </li>
          ))}
        </ul>

        <h3>Version</h3>
        <p>
          {APP_VERSION}
          <span className="muted">
            {' '}· built {formatDate(new Date(BUILD_DATE))}
            {BUILD_COMMIT && (
              <>
                {' '}from{' '}
                <a href={`${REPO}/commit/${BUILD_COMMIT}`} target="_blank" rel="noreferrer">
                  {BUILD_COMMIT}
                </a>
              </>
            )}
          </span>
        </p>
      </section>
    </div>
  )
}
