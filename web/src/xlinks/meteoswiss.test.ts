import { expect, it } from 'vitest'
import { pageNear, pageOf } from './meteoswiss'
import type { ForecastPoint } from '../data_providers/meteoswiss/types'

const path = (kind: number, name: string) => pageOf({ kind, name })?.url.replace('https://www.meteoswiss.admin.ch/local-forecasts/', '') ?? null

it('gives a place’s page as MeteoSwiss’s site has it', () => {
  expect(['3818 Grindelwald', '5742 Kölliken', '1464 Chêne-Pâquier', "1660 L'Etivaz", '3074 Muri b. Bern', '7515 Sils/Segl Baselgia', '6635 Gerra (Verzasca)', '8001 Zürich', '1201 Genève'].map((n) => path(2, n))).toEqual([
    'grindelwald/3818.html', 'koelliken/5742.html', 'chene-paquier/1464.html', 'l-etivaz/1660.html', 'muri-b-bern/3074.html', 'sils-segl-baselgia/7515.html', 'gerra-verzasca-/6635.html', 'zurich/8001.html', 'geneva/1201.html'])
  expect(path(3, 'Grosse Scheidegg')).toBe('grosse-scheidegg.html')
})

it('has none for stations, post offices and the few without a page', () => {
  expect([path(1, 'Engelberg'), path(2, '1000 Lausanne 25'), path(3, 'Breithorn (Blatten)'), path(3, 'Fiescheralp ')]).toEqual([null, null, null, null])
})

it('takes the nearest place’s for a station, not one far away', () => {
  const at = (kind: number, name: string, x: number) => ({ kind, id: x, name, height_m: 1000, x, y: 0, days: [] }) as ForecastPoint
  const station = at(1, 'Engelberg', 0)
  expect(pageNear(station, [station, at(2, '6388 Grafenort', 2900), at(2, '6390 Engelberg', 500)])?.name).toBe('Engelberg')
  expect(pageNear(station, [station, at(2, '6388 Grafenort', 3100)])).toBeNull()
})
