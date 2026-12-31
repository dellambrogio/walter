import { useEffect, useState } from 'react'
import { WEBSITE_ID } from '../../analytics/analytics'
import { fetchFreshness, type Freshness } from '../../data_providers/freshness'
import { DATA_RELEASE, REPO, formatDate, formatDay, releaseDate } from '../../storage/version'
import { FEATURES } from '../shared/features'
import { UserData } from './UserData'
import { BottomSheet } from '../mobile/BottomSheet'
import { FieldRow, LinkRow, Row, Rows } from '../mobile/MenuRows'

type Source = {
  name: string
  url: string
  what: string
  credit?: string // as its licence asks (doc/data-providers.md) and as on its map layers
  photos?: boolean
}

const SOURCES: Source[] = [
  { name: 'SchweizMobil', url: 'https://schweizmobil.ch', what: 'hiking routes, snowshoe and winter hiking trails and their status, cycling, mountain bike and skating routes', credit: '© FEDRO / SchweizMobil' },
  { name: 'ARE', url: 'https://www.are.admin.ch', what: 'how busy the roads of the cycling, mountain bike and skating routes are (national traffic model 2023)', credit: '© Federal Office for Spatial Development ARE' },
  { name: 'swisstopo', url: 'https://www.swisstopo.admin.ch', what: 'maps, trails, lifts, mountain restaurants, forest, canton borders, the heights of the ski trails and sledge runs (swissALTI3D)', credit: '© swisstopo' },
  { name: 'swissALTIRegio', url: 'https://www.swisstopo.admin.ch/en/height-model-swissaltiregio', what: 'the heights the best viewpoints are worked out from', credit: 'Bundesamt für Landestopografie swisstopo; Tarquini S., I. Isola, M. Favalli, A. Battistini, G. Dotta (2023). TINITALY, a digital elevation model of Italy with a 10 meters cell size (Version 1.1). Istituto Nazionale di Geofisica e Vulcanologia (INGV). https://doi.org/10.13127/tinitaly/1.1; DGM Österreich, geoland.at; DGM1, Bayerische Vermessungsverwaltung – www.geodaten.bayern.de; DGM1, Baden-Württemberg: LGL, www.lgl-bw.de, dl-de/by-2-0; RGEAlti, Institut National de l’information géographique et forestière, données originales téléchargées sur https://geoservices.ign.fr/rgealti#telechargement5m, mise à jour du juillet 2023' }, // the credit its terms ask for, whole
  { name: 'SLF', url: 'https://www.slf.ch', what: 'avalanche bulletin, this season’s avalanche accidents', credit: '© WSL Institute for Snow and Avalanche Research SLF (CC BY 4.0)' },
  { name: 'MeteoSwiss', url: 'https://www.meteoswiss.admin.ch', what: 'weather, webcams, fog, wind, rain and snow on the map (ICON-CH1 and ICON-CH2 models), snow depth and fresh snow (with the SLF)', credit: '© MeteoSwiss' },
  { name: 'FOEN', url: 'https://www.bafu.admin.ch', what: 'wildlife areas, guardian dogs, Swiss Parks, tree types and vegetation height (with the WSL)', credit: '© FOEN, © FOEN / WSL' },
  { name: 'sharedmobility.ch', url: 'https://sharedmobility.ch', what: 'car sharing stations', credit: '© sharedmobility.ch (SFOE)' },
  { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright', what: 'SAC huts, places, mountain restaurants’ opening hours and websites, accommodation and services, ski trails, sledge runs, peaks, lift websites', credit: '© OpenStreetMap contributors (ODbL)' },
  { name: 'FOT (BAV)', url: 'https://www.bav.admin.ch', what: 'public transport stops', credit: '© FOT (BAV)' },
  { name: 'transport.opendata.ch', url: 'https://transport.opendata.ch', what: 'connections', credit: 'Timetable data: opentransportdata.swiss' },
  { name: 'opentransportdata.swiss', url: 'https://opentransportdata.swiss', what: 'the line of a connection on the map', credit: 'Timetable data: opentransportdata.swiss' },
  { name: 'Webcams', url: 'https://github.com/dellambrogio/walter/tree/main/data/webcam', what: 'hotels’, huts’, lifts’ and resorts’ webcams', credit: 'Images © their owners' },
  { name: 'MySwitzerland', url: 'https://www.myswitzerland.com', what: 'stage descriptions', credit: '© MySwitzerland (CC BY-SA 4.0)' },
  { name: 'Wikimedia Commons', url: 'https://commons.wikimedia.org', what: 'photos', credit: 'Author and licence with each photo', photos: true },
  { name: 'Mapzen', url: 'https://registry.opendata.aws/terrain-tiles/', what: '3D terrain', credit: 'Terrain © Mapzen, AWS Open Data' },
  { name: 'MapLibre', url: 'https://maplibre.org', what: 'map' },
  { name: 'CesiumJS', url: 'https://cesium.com/platform/cesiumjs/', what: 'the Flyover, over swisstopo’s terrain, aerial photos and buildings', credit: '© Cesium GS, Inc. and contributors (Apache 2.0)' },
]

// The bundle's data in the order it ages, fastest first
const DATES: [keyof Freshness['dates'], string][] = [
  ['webcams', 'Webcams'],
  ['stops', 'Public transport stops'],
  ['trails', 'Hiking routes, trails, lifts'],
  ['places', 'Huts, places, peaks, ski trails'],
]

type Props = {
  onMyHikesChanged: () => void // after an import
  onClose: () => void
  onBack?: () => void
}

const PAGES = { fresh: 'Last updated', sources: 'Providers and credits', yours: 'Your data' }

/** Walter's data, a page each: how fresh it is, where it comes from (each source with its credit), and the visitor's own: what leaves the browser,
 *  what's kept in it, export, import and Reset. */
export function DataDialog({ onMyHikesChanged, onClose, onBack }: Props) {
  const [page, setPage] = useState<keyof typeof PAGES | null>(null)
  const [fresh, setFresh] = useState<Freshness | null>(null)
  useEffect(() => {
    let open = true
    void fetchFreshness().then((f) => open && setFresh(f))
    return () => {
      open = false
    }
  }, [])

  if (!page) {
    return (
      <BottomSheet key="data" title="Data" onClose={onClose} onBack={onBack}>
        <Rows>
          <Row name={PAGES.fresh} sub="How old the maps, stops and forecasts are" onClick={() => setPage('fresh')} />
          <Row name={PAGES.sources} sub="Where it all comes from" onClick={() => setPage('sources')} />
        </Rows>
        <Rows>
          <Row name={PAGES.yours} sub="What’s kept and sent; export, import, reset" onClick={() => setPage('yours')} />
        </Rows>
      </BottomSheet>
    )
  }
  return (
    <BottomSheet key={page} title={PAGES[page]} onClose={onClose} onBack={() => setPage(null)} depth={onBack ? 3 : 2}>
      {page === 'fresh' && (
        <>
          <Rows>
            <FieldRow name="Weather, connections, closures" now="live" />
            {fresh?.forecast && <FieldRow name="Fog, snow, wind, rain" now={formatDate(new Date(fresh.forecast), 'Europe/Zurich', 'short')} />}
            {DATES.map(([what, name]) => fresh?.dates[what] && <FieldRow key={what} name={name} now={formatDay(fresh.dates[what])} />)}
          </Rows>
          <Rows>
            {DATA_RELEASE
              ? <LinkRow name="Data version" sub={releaseDate(DATA_RELEASE) && `published ${releaseDate(DATA_RELEASE)}`} now={DATA_RELEASE} url={`${REPO}/releases/tag/${DATA_RELEASE}`} />
              : <FieldRow name="Data version" now="local bundle" />}
          </Rows>
        </>
      )}
      {page === 'sources' && (
        <>
          <Rows>
            {SOURCES.filter((d) => !d.photos || FEATURES.photos).map((d) => (
              <LinkRow key={d.name} name={d.name} sub={<>{d.what}{d.credit && <i>{d.credit}</i>}</>} url={d.url} />
            ))}
          </Rows>
          <Rows><LinkRow name="Details and licences" url="https://github.com/dellambrogio/walter/blob/main/doc/data-providers.md" /></Rows>
        </>
      )}
      {page === 'yours' && (
        <>
          <UserData myHikes={FEATURES.myHikes} onMyHikesChanged={onMyHikesChanged} />
          <h3 className="m-rows-title">Where it goes</h3>
          <ul className="m-sent">
            <li>
              <strong>Only in this browser:</strong> your settings, favourites, hiked marks, filter presets and My Hikes
            </li>
            <li>
              <strong>Never sent or kept:</strong> your position when you press My location on the map; only the map around it is downloaded
            </li>
            <li>
              <strong>Sent to find connections:</strong> your start station, the hike’s start and end, the time;
              when you press Locate me, roughly where you are
            </li>
            <li>
              <strong>Sent for search, map, weather and photos:</strong> the words you type, the area or hike you look at
            </li>
            <li>
              <strong>Sent if you send feedback:</strong> what you write in the form, Walter’s version and the activity, to{' '}
              <a href="https://tally.so/help/privacy-policy" target="_blank" rel="noreferrer">Tally</a>, whose form it is
            </li>
            {WEBSITE_ID && (
              <li>
                <strong>Counted, without cookies:</strong> that you opened Walter and which features you used (activities, layers, Plan, Flyover…), never
                which hike, station or place. <a href="https://umami.is/privacy" target="_blank" rel="noreferrer">Umami</a> counts them: it sees your IP
                address and browser, to tell visitors apart and their rough location, and doesn’t keep the address with the counts
              </li>
            )}
          </ul>
        </>
      )}
    </BottomSheet>
  )
}
