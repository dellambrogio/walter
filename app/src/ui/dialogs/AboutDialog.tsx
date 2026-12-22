import { useEffect } from 'react'
import { APP_VERSION, BUILD_COMMIT, BUILD_DATE } from '../../storage/version'

const INSPIRATION = ['Lorenz Hurni', 'Rene Sieber', 'Raluca Nicola', 'Julia Mia Stirnemann', 'Sandra Greulich']

// Swiss time, as the app's other times
const BUILT = new Date(BUILD_DATE).toLocaleString('en-GB', { timeZone: 'Europe/Zurich', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })

type Props = {
  onClose: () => void
}

/** What Walter is, and who made it. Its data is in DataDialog. */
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
          <h2>Walter</h2>
          <button className="close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </header>
        <p className="about-version">
          Version {APP_VERSION}
          <span className="muted">
            {' '}· built {BUILT}
            {BUILD_COMMIT && (
              <>
                {' '}from{' '}
                <a href={`https://github.com/dellambrogio/walter/commit/${BUILD_COMMIT}`} target="_blank" rel="noreferrer">
                  {BUILD_COMMIT}
                </a>
              </>
            )}
          </span>
        </p>
        <p>
          Developed by Michele Dell'Ambrogio and Isabella Flüeler.
        </p>
        <p>
          Source code on{' '}
          <a href="https://github.com/dellambrogio/walter" target="_blank" rel="noreferrer">
            GitHub ↗
          </a>
        </p>

        <h3>Thanks for the inspiration</h3>
        <p>{INSPIRATION.join(', ')}</p>
      </section>
    </div>
  )
}
