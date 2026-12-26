// The MeteoSwiss local forecast per day. First the bundle's (forecast/daily.json, made by the deploy with
// data/weather/forecast.py: ~0.4 MB gzipped), while its run is recent. Else read by the browser straight from
// MeteoSwiss's open data: the newest run's daily files, condensed to the same form, cached here for 3 hours.
//
// MeteoSwiss publishes a run every 3 hours on data.geo.admin.ch: one CSV per parameter, each covering all
// ~5,800 forecast points (stations, postcode centres, mountain points), 9 days. We read 4 daily parameters
// (~1.3 MB each) and the point list (~0.8 MB): about 6 MB, uncompressed. Only the file names are sent.

import { getOne, put, CACHE } from '../../storage/store'
import { track } from '../../ui/shared/loading'
import { getOptionalJson } from '../bundle'
import type { ForecastDay, ForecastFile, ForecastPoint } from './types'

const COLLECTION = 'ch.meteoschweiz.ogd-local-forecasting'
const STAC = `https://data.geo.admin.ch/api/stac/v1/collections/${COLLECTION}/items`
const FILES = `https://data.geo.admin.ch/${COLLECTION}`
/** Daily values for local days (00:00-24:00), in the order of ForecastDay */
export const PARAMS = ['jp2000d0', 'rka150p0', 'tre200pn', 'tre200px'] as const
const CACHE_KEY = 'meteoswiss'
const FRESH_MS = 3 * 3600_000 // MeteoSwiss runs every 3 hours

/** The bundle's forecast is used until its run is this old: the deploy makes a new one about every 3 hours; much older, it
 *  didn't work and the site has the data Release's copy */
const BUNDLE_MS = 12 * 3600_000
export const recent = (run: string, now = Date.now()) => now - Date.parse(run) < BUNDLE_MS

/** The forecast without the days before `today`: it may have been made or kept yesterday */
export function fromToday(file: ForecastFile, today: string): ForecastFile {
  const past = file.dates.filter((d) => d < today).length
  return past ? { ...file, dates: file.dates.slice(past), points: file.points.map((p) => ({ ...p, days: p.days.slice(past) })) } : file
}

type Cached = { fetched_at: number; file: ForecastFile }

let pending: Promise<ForecastFile> | null = null

/** The forecast: the bundle's while it's recent, else this browser's cache while it's fresh, else from MeteoSwiss (the
 *  old one if that fails) */
export function forecast(): Promise<ForecastFile> {
  pending ??= load().then((file) => fromToday(file, swissDate(new Date()))).catch((e) => {
    pending = null // try again next time
    throw e
  })
  return pending
}

async function load(): Promise<ForecastFile> {
  const bundle = await getOptionalJson<ForecastFile>('forecast/daily.json')
  if (bundle && recent(bundle.run)) return bundle
  const cached = await getOne<Cached>(CACHE, CACHE_KEY).catch(() => undefined)
  if (cached && Date.now() - cached.fetched_at < FRESH_MS) return cached.file
  try {
    const file = await track('Weather forecast', download(new Date()))
    await put(CACHE, { fetched_at: Date.now(), file } satisfies Cached, CACHE_KEY).catch(() => undefined)
    return file
  } catch (e) {
    if (cached) return cached.file
    throw e
  }
}

async function text(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`MeteoSwiss: ${response.status} for ${url}`)
  return new TextDecoder('windows-1252').decode(await response.arrayBuffer()) // the point names have accents
}

async function download(now: Date): Promise<ForecastFile> {
  const { run, item } = await latestRun(now)
  const base = `${FILES}/${item}/vnut12.lssw.${run}`
  const [meta, ...files] = await Promise.all([text(`${FILES}/ogd-local-forecasting_meta_point.csv`), ...PARAMS.map((p) => text(`${base}.${p}.csv`))])
  const runIso = `${run.slice(0, 4)}-${run.slice(4, 6)}-${run.slice(6, 8)}T${run.slice(8, 10)}:${run.slice(10, 12)}:00Z`
  return digest(runIso, meta, files, swissDate(now))
}

const ymd = (d: Date) => d.toISOString().slice(0, 10).replaceAll('-', '')

/** The newest run with all our parameters, and its STAC item (one item per UTC day) */
async function latestRun(now: Date): Promise<{ run: string; item: string }> {
  for (const day of [now, new Date(now.getTime() - 86400_000)]) {
    const item = `${ymd(day)}-ch`
    const response = await fetch(`${STAC}/${item}`)
    if (response.status === 404) continue
    if (!response.ok) throw new Error(`MeteoSwiss: ${response.status}`)
    const assets: Record<string, unknown> = (await response.json()).assets ?? {}
    const params = new Map<string, Set<string>>()
    for (const name of Object.keys(assets)) {
      const parts = name.split('.') // vnut12.lssw.202610252300.jp2000d0.csv
      if (parts.length === 5) params.set(parts[2], (params.get(parts[2]) ?? new Set()).add(parts[3]))
    }
    const complete = [...params].filter(([, have]) => PARAMS.every((p) => have.has(p))).map(([run]) => run)
    if (complete.length) return { run: complete.sort().at(-1)!, item }
  }
  throw new Error('No complete MeteoSwiss forecast in the last two days')
}

/** "YYYY-MM-DD" today in Switzerland */
export const swissDate = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })

const unquote = (v: string) => v.replace(/^"(.*)"$/, '$1')

/** The point list and the parameter files (in PARAMS order) -> the forecast from `today` on. Points without values are left out. */
export function digest(run: string, meta: string, files: string[], today: string): ForecastFile {
  const values = new Map<string, Map<string, ForecastDay>>() // "kind/id" -> date -> values
  files.forEach((content, field) => {
    const lines = content.split(/\r?\n/)
    for (let i = 1; i < lines.length; i++) {
      const [id, kind, stamp, value] = lines[i].split(';')
      if (!stamp || value === undefined || value === '' || value === '-') continue
      const date = `${stamp.slice(0, 4)}-${stamp.slice(4, 6)}-${stamp.slice(6, 8)}`
      if (date < today) continue
      const key = `${kind}/${id}`
      let byDate = values.get(key)
      if (!byDate) values.set(key, (byDate = new Map()))
      let day = byDate.get(date)
      if (!day) byDate.set(date, (day = [null, null, null, null]))
      day[field] = Number(value)
    }
  })
  const dates = [...new Set([...values.values()].flatMap((m) => [...m.keys()]))].sort()
  const lines = meta.split(/\r?\n/).filter(Boolean)
  const header = lines[0].split(';').map(unquote)
  const col = (name: string) => header.indexOf(name)
  const [cId, cKind, cPostal, cName, cHeight, cEast, cNorth] = [
    'point_id', 'point_type_id', 'postal_code', 'point_name', 'point_height_masl', 'point_coordinates_lv95_east', 'point_coordinates_lv95_north',
  ].map(col)
  const points: ForecastPoint[] = []
  for (const line of lines.slice(1)) {
    const r = line.split(';').map(unquote)
    const byDate = values.get(`${r[cKind]}/${r[cId]}`)
    if (!byDate) continue
    points.push({
      kind: Number(r[cKind]),
      id: Number(r[cId]),
      name: [r[cPostal], r[cName]].filter(Boolean).join(' '),
      height_m: Math.round(Number(r[cHeight])),
      x: Math.round(Number(r[cEast])),
      y: Math.round(Number(r[cNorth])),
      days: dates.map((d) => byDate.get(d) ?? null),
    })
  }
  return { run, dates, points }
}
