import { useEffect } from 'react'
import { APP_VERSION, BUILD_COMMIT, BUILD_DATE } from '../../storage/version'
import { FEATURES } from '../shared/features'

type Source = { name: string; url: string; what: string; photos?: boolean }

const SOURCES: Source[] = [
  { name: 'SchweizMobil', url: 'https://schweizmobil.ch', what: 'hiking routes, snowshoe and winter hiking trails and their status, cycling, mountain bike and skating routes' },
  { name: 'swisstopo', url: 'https://www.swisstopo.admin.ch', what: 'maps, trails, lifts, forest, canton borders, the heights of the ski trails and sledge runs (swissALTI3D)' },
  { name: 'SLF', url: 'https://www.slf.ch', what: 'avalanche bulletin (CC BY 4.0)' },
  { name: 'MeteoSwiss', url: 'https://www.meteoswiss.admin.ch', what: 'weather, webcams, fog, wind, rain and snow on the map (ICON-CH1 and ICON-CH2 models), snow depth (with the SLF)' },
  { name: 'FOEN', url: 'https://www.bafu.admin.ch', what: 'wildlife areas, guardian dogs, Swiss Parks, tree types and vegetation height (with the WSL)' },
  { name: 'sharedmobility.ch', url: 'https://sharedmobility.ch', what: 'car sharing stations' },
  { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright', what: 'SAC huts, places, accommodation and services, ski trails, sledge runs, peaks, lift websites' },
  { name: 'transport.opendata.ch', url: 'https://transport.opendata.ch', what: 'connections' },
  { name: 'Webcams', url: 'https://github.com/dellambrogio/walter/tree/main/data/webcam', what: 'hotels’, huts’, lifts’ and resorts’ webcams, images by their owners' },
  { name: 'MySwitzerland', url: 'https://www.myswitzerland.com', what: 'stage descriptions and photos' },
  { name: 'Wikimedia Commons', url: 'https://commons.wikimedia.org', what: 'photos', photos: true },
  { name: 'Mapzen', url: 'https://registry.opendata.aws/terrain-tiles/', what: '3D terrain' },
  { name: 'MapLibre', url: 'https://maplibre.org', what: 'map' },
]

const INSPIRATION = ['Lorenz Hurni', 'Rene Sieber', 'Raluca Nicola', 'Julia Mia Stirnemann', 'Sandra Greulich']

type Props = {
  credits: string[] // data credits of what the map shows
  onClose: () => void
}

/** What Walter is, who made it, and where its data comes from. */
export function AboutDialog({ credits, onClose }: Props) {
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
            {' '}· built {new Date(BUILD_DATE).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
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
          Developed by <strong>Michele Dell'Ambrogio</strong> and <strong>Isabella Flüeler</strong>.
        </p>
        <p>
          Source code on{' '}
          <a href="https://github.com/dellambrogio/walter" target="_blank" rel="noreferrer">
            GitHub ↗
          </a>
        </p>

        <h3>Thanks for the inspiration</h3>
        <p>{INSPIRATION.join(', ')}</p>

        <h3>Data providers</h3>
        <ul className="about-sources">
          {SOURCES.filter((d) => !d.photos || FEATURES.photos).map((d) => (
            <li key={d.name}>
              <a href={d.url} target="_blank" rel="noreferrer">
                {d.name}
              </a>{' '}
              <span className="muted">· {d.what}</span>
            </li>
          ))}
        </ul>
        <p className="muted">
          Everything runs in your browser. Your start station, settings and My Hikes stay there; only the station
          name and stop ids go to transport.opendata.ch to look up connections.
        </p>

        <h3>Credits for the map as shown</h3>
        <ul className="credits">
          {[...new Set(['© swisstopo', ...credits])].map((c) => (
            <li key={c}>{c}</li>
          ))}
          <li>MapLibre</li>
        </ul>
      </section>
    </div>
  )
}
