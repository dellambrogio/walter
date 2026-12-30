// How fresh the site's data is, for the Data dialog: the bundle's own dates (freshness.json, data/export/freshness.py)
// and the run of the forecasts, which the deploy makes afresh after the bundle.

import { getOptionalJson } from './bundle'

export type Freshness = {
  forecast: string | null // the forecasts' run (ISO 8601), the oldest of them; null without any
  dates: { trails?: string; places?: string; stops?: string; webcams?: string } // YYYY-MM-DD; none in a bundle from before
}

const FORECASTS = ['fog', 'snow', 'wind', 'clouds']

export async function fetchFreshness(): Promise<Freshness> {
  const [dates, ...indexes] = await Promise.all([
    getOptionalJson<Freshness['dates']>('freshness.json'),
    ...FORECASTS.map((f) => getOptionalJson<{ run: string }>(`${f}/index.json`)),
  ])
  const runs = indexes.flatMap((i) => (i ? [i.run] : [])).sort()
  return { forecast: runs[0] ?? null, dates: dates ?? {} }
}
