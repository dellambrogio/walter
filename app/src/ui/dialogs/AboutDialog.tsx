import { useEffect } from 'react'
import { APP_VERSION, BUILD_COMMIT, BUILD_DATE, REPO, WHATSAPP, formatDate } from '../../storage/version'
import { CloseIcon } from '../shared/CloseIcon'
import { AboutLogo } from './AboutLogo'

const INSPIRATION: { name: string; url?: string }[] = [
  { name: 'Lorenz Hurni', url: 'https://de.wikipedia.org/wiki/Lorenz_Hurni' },
  { name: 'Rene Sieber', url: 'https://atlasderschweiz.ch/' },
  { name: 'Raluca Nicola', url: 'https://raluca-nicola.net/' },
  { name: 'Julia Mia Stirnemann', url: 'https://www.worldmapgenerator.com/' },
  { name: 'Sandra Greulich', url: 'https://www.climbing-map.com/' },
  { name: 'Simon Willi', url: 'https://jusi-touren.ch/' },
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
        <AboutLogo />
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
