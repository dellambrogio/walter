// This season's avalanche accidents in Switzerland, from the SLF's list: it can't be read from a browser (no CORS), so
// it's in the bundle (accidents/index.json), made afresh for the site about every 3 hours with data/weather/accidents.py. CC BY 4.0: the
// credit is the institute's name and the date the list was retrieved (accidentsSource).

import type { Feature, FeatureCollection, Point } from 'geojson'
import { getOptionalJson } from '../bundle'

/** The list on SLF's site */
export const ACCIDENTS_PAGE = 'https://www.slf.ch/en/avalanches/avalanches-and-avalanche-accidents/all-reported-avalanche-accidents-in-current-year/'

/** An accident as in the bundle; null or '': not reported */
export type Accident = {
  date: string // YYYY-MM-DD
  place: string // the municipality, or two of them
  canton: string
  height_m: number | null // where the avalanche started
  aspect: string // N, NE…
  danger: string // forecast there that day, as the SLF writes it: "3+"
  dead: number | null
  caught: number | null
  buried: number | null // fully
  activity: string // ACTIVITIES
}
/** With its text on the map: the date and the place */
export type AccidentProperties = Accident & { text: string }
export type AccidentsFile = FeatureCollection<Point, Accident> & { retrieved: string }
export type AccidentCollection = FeatureCollection<Point, AccidentProperties> & { retrieved: string }

// as the SLF's list explains them
const ACTIVITIES: Record<string, string> = {
  tour: 'Backcountry tour',
  offpiste: 'Off-piste',
  'transportation.corridor': 'On a ski run or road',
  building: 'In a building',
}

const day = (date: string, year: boolean) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' })

/** The SLF's season a day is in, by the year it starts: from 1 October */
const season = (date: string) => Number(date.slice(0, 4)) - (date.slice(5, 7) < '10' ? 1 : 0)

/** The file with each accident's text for the map; without accidents once its season is over (an old bundle's) */
export function onMap(file: AccidentsFile, today: string): AccidentCollection {
  const features = season(file.retrieved) === season(today) ? file.features : []
  return {
    ...file,
    features: features.map((f): Feature<Point, AccidentProperties> => ({ ...f, properties: { ...f.properties, text: `${day(f.properties.date, false)}\n${f.properties.place}` } })),
  }
}

/** This season's accidents; null when the bundle has none or can't be reached */
export async function fetchAccidents(): Promise<AccidentCollection | null> {
  const file = await getOptionalJson<AccidentsFile>('accidents/index.json')
  return file && onMap(file, new Date().toISOString().slice(0, 10))
}

const people = (n: number) => (n === 1 ? '1 person' : `${n} people`)

/** An accident in words, its title first */
export function accidentLines(p: Accident): [string, ...string[]] {
  const buried = p.buried ? `${p.buried} fully buried` : ''
  const dead = p.dead ? `${p.dead} died` : ''
  const who = p.caught ? [`${people(p.caught)} caught`, buried, dead].filter(Boolean).join(', ') : [buried, dead].filter(Boolean).join(', ')
  const height = p.height_m ? `${p.height_m.toLocaleString('de-CH')} m` : ''
  const where = [ACTIVITIES[p.activity], height, p.aspect && `${p.aspect} slope`].filter(Boolean).join(' · ')
  return [`Avalanche accident · ${day(p.date, true)}`, ...[`${p.place} (${p.canton})`, who, where, p.danger && `Danger forecast that day: ${p.danger}`].filter(Boolean)]
}

/** The credit the SLF asks for */
export const accidentsSource = (retrieved: string) => `Source: WSL Institute for Snow and Avalanche Research SLF, retrieved on ${day(retrieved, true)}`
