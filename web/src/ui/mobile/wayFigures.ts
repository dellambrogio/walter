import type { HourWeather } from '../../data_providers/meteoswiss/api'

/** The hours' weather in figures: the coldest and warmest anywhere on the way, the rain and sunshine in all, the most
 *  likely rain and the strongest gust of any hour; null for what no hour has */
export function wayFigures(hours: HourWeather[]) {
  const of = (fields: ('low' | 'top' | 'rain' | 'chance' | 'sun' | 'gust')[], sum: (values: number[]) => number) => {
    const values = hours.flatMap((h) => fields.flatMap((f) => h[f] ?? []))
    return values.length ? sum(values) : null
  }
  const all = (values: number[]) => values.reduce((a, b) => a + b, 0)
  const most = (values: number[]) => Math.max(...values)
  return { low: of(['low', 'top'], (v) => Math.min(...v)), high: of(['low', 'top'], most), rain: of(['rain'], all), chance: of(['chance'], most), sun: of(['sun'], all), gust: of(['gust'], most) }
}
