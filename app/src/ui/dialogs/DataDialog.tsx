import { useEffect } from 'react'
import { FEATURES } from '../shared/features'

type Source = {
  name: string
  url: string
  what: string
  credit?: string // as its licence asks (doc/data-providers.md) and as on its map layers
  photos?: boolean
}

const SOURCES: Source[] = [
  { name: 'SchweizMobil', url: 'https://schweizmobil.ch', what: 'hiking routes, snowshoe and winter hiking trails and their status, cycling, mountain bike and skating routes', credit: '© FEDRO / SchweizMobil' },
  { name: 'swisstopo', url: 'https://www.swisstopo.admin.ch', what: 'maps, trails, lifts, forest, canton borders, the heights of the ski trails and sledge runs (swissALTI3D)', credit: '© swisstopo' },
  { name: 'SLF', url: 'https://www.slf.ch', what: 'avalanche bulletin', credit: '© SLF (CC BY 4.0)' },
  { name: 'MeteoSwiss', url: 'https://www.meteoswiss.admin.ch', what: 'weather, webcams, fog, wind, rain and snow on the map (ICON-CH1 and ICON-CH2 models), snow depth (with the SLF)', credit: '© MeteoSwiss' },
  { name: 'FOEN', url: 'https://www.bafu.admin.ch', what: 'wildlife areas, guardian dogs, Swiss Parks, tree types and vegetation height (with the WSL)', credit: '© FOEN, © FOEN / WSL' },
  { name: 'sharedmobility.ch', url: 'https://sharedmobility.ch', what: 'car sharing stations', credit: '© sharedmobility.ch (SFOE)' },
  { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright', what: 'SAC huts, places, accommodation and services, ski trails, sledge runs, peaks, lift websites', credit: '© OpenStreetMap contributors (ODbL)' },
  { name: 'FOT (BAV)', url: 'https://www.bav.admin.ch', what: 'public transport stops', credit: '© FOT (BAV)' },
  { name: 'transport.opendata.ch', url: 'https://transport.opendata.ch', what: 'connections' },
  { name: 'opentransportdata.swiss', url: 'https://opentransportdata.swiss', what: 'the line of a connection on the map' },
  { name: 'Webcams', url: 'https://github.com/dellambrogio/walter/tree/main/data/webcam', what: 'hotels’, huts’, lifts’ and resorts’ webcams', credit: 'Images © their owners' },
  { name: 'MySwitzerland', url: 'https://www.myswitzerland.com', what: 'stage descriptions and photos', credit: '© MySwitzerland (CC BY-SA 4.0), photos by their owners' },
  { name: 'Wikimedia Commons', url: 'https://commons.wikimedia.org', what: 'photos', credit: 'Author and licence with each photo', photos: true },
  { name: 'Mapillary', url: 'https://www.mapillary.com', what: 'street-level photos', credit: 'Author with each photo (CC BY-SA 4.0)', photos: true },
  { name: 'Mapzen', url: 'https://registry.opendata.aws/terrain-tiles/', what: '3D terrain', credit: 'Terrain © Mapzen, AWS Open Data' },
  { name: 'MapLibre', url: 'https://maplibre.org', what: 'map' },
]

type Props = {
  onClose: () => void
}

/** Where Walter's data comes from, each source with its credit, and what leaves the browser. */
export function DataDialog({ onClose }: Props) {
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
      <section className="dialog about" role="dialog" aria-modal="true" aria-label="Data">
        <header>
          <h2>Data</h2>
          <button className="close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </header>
        <div className="about-sources-head">
          <h3 id="about-sources">Providers and credits</h3>
          <a href="https://github.com/dellambrogio/walter/blob/main/doc/data-providers.md" target="_blank" rel="noreferrer">
            Details and licences ↗
          </a>
        </div>
        <ul className="about-sources" aria-labelledby="about-sources" tabIndex={0}>
          {SOURCES.filter((d) => !d.photos || FEATURES.photos).map((d) => (
            <li key={d.name}>
              <a href={d.url} target="_blank" rel="noreferrer">
                {d.name}
              </a>
              <span className="muted">{d.what}</span>
              {d.credit && <span className="muted">{d.credit}</span>}
            </li>
          ))}
        </ul>

        <h3>User data</h3>
        <p>Your settings, favourites and My Hikes are kept in this browser only.</p>
        <p className="muted">Walter asks the providers directly, sending only what each needs:</p>
        <ul className="about-sent muted">
          <li>connections: your start station, the hike’s start and end, the time</li>
          <li>search: the words you type</li>
          <li>map, weather and photos: the area or hike you look at</li>
        </ul>
      </section>
    </div>
  )
}
