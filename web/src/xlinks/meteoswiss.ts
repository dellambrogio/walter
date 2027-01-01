// Links to MeteoSwiss's site: a webcam's page, and a forecast point's own. The point's address is the place's name and postcode (a mountain's only its name), worked out from the
// point list and checked against the site's own list of pages (sitemap.xml, January 2027). Their app opens none of these (README.md)

import type { ForecastPoint } from '../data_providers/meteoswiss/types'

export type ForecastPage = { name: string; url: string }

/** One of its webcams, by its station */
export const webcamPage = (station: string) =>
  `https://www.meteoswiss.admin.ch/services-and-publications/applications/measurement-values-and-measuring-networks.html#param=messnetz-webcams&station=${station}`

const PLACE = 2
const MOUNTAIN = 3
const NEAR_M = 3000
/** Those the English site names in English */
const ENGLISH: Record<string, string> = { Zürich: 'zurich', Genève: 'geneva', Luzern: 'lucerne' }
/** Without a page, or under another name */
const NONE = new Set(['Saclentse', 'Ouest romand', 'Flachland Deutschschweiz', 'Basso Ticino', 'Pointe de la Plaine Morte', 'Fiescheralp', 'Pointe des Mossettes', 'La Foilleuse', 'Seileggu-Grat', 'Bietschbach', 'Cabane des Aiguilles Rouges ACAR'])

const slug = (name: string) => name.toLowerCase().replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue')
  .normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-') // "Gerra (Verzasca)" ends in a dash there too

/** Null for a weather station, a post office ("1000 Lausanne 25") and the few others without one */
export function pageOf({ kind, name: full }: Pick<ForecastPoint, 'kind' | 'name'>): ForecastPage | null {
  const [, postcode, name] = /^(?:(\d{4}) )?(.*?)\s*$/.exec(full)!
  if (NONE.has(name) || /\d/.test(name)) return null
  const url = (path: string) => ({ name, url: `https://www.meteoswiss.admin.ch/local-forecasts/${path}.html` })
  if (kind === PLACE && postcode) return url(`${ENGLISH[name] ?? slug(name)}/${postcode}`)
  return kind === MOUNTAIN && !name.includes('(') ? url(slug(name)) : null
}

/** The point's page, else that of the nearest one with a page, at most 3 km away */
export function pageNear(point: ForecastPoint, points: ForecastPoint[]): ForecastPage | null {
  const own = pageOf(point)
  if (own) return own
  const away = (p: ForecastPoint) => Math.hypot(p.x - point.x, p.y - point.y)
  const near = points.filter((p) => away(p) <= NEAR_M && pageOf(p)).sort((a, b) => away(a) - away(b))[0]
  return near ? pageOf(near) : null
}
