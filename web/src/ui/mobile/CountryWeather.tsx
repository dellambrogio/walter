// A day's weather over Switzerland at a glance: its outline with an icon in a few places, and under it, apart, from the coldest to the warmest of their highest temperatures (MeteoSwiss's forecast)

import { useEffect, useState } from 'react'
import { Thermometer } from 'lucide-react'
import { fetchCountryWeather, type WeatherPoints } from '../../data_providers/meteoswiss/api'
import { icon, sky, temp, type Sky } from '../../data_providers/meteoswiss/weather'
import { dayName, todayIso } from '../shared/dates'
import { BORDER, onMinimap, SIZE } from '../panels/switzerland'

const WORDS: Record<Sky, string> = { sun: 'sunny', partly: 'partly sunny', cloud: 'cloudy', rain: 'rain', snow: 'snow' }

/** Days to pick from, each with its small map: in Plan without a hike, and in Weather (its ×). day: the one picked, '' none */
export function CountryDays({ weather, days, day, onPick }: { weather: WeatherPoints | null; days: string[]; day: string; onPick: (day: string) => void }) {
  return (
    <div className="m-country-days">
      {days.map((d) => (
        <button key={d} type="button" className="m-country-day" aria-pressed={d === day} onClick={() => onPick(d)}>
          <strong>{d === todayIso() ? 'Today' : dayName(d)}</strong>
          <CountryWeather weather={weather} day={d} />
        </button>
      ))}
    </div>
  )
}

/** null while loading, or without a forecast */
export function useCountryWeather(): WeatherPoints | null {
  const [weather, setWeather] = useState<WeatherPoints | null>(null)
  useEffect(() => {
    let live = true
    fetchCountryWeather().then((w) => live && setWeather(w), () => {}) // the days are there without it
    return () => {
      live = false
    }
  }, [])
  return weather
}

function CountryWeather({ weather, day }: { weather: WeatherPoints | null; day: string }) {
  const i = weather?.dates.indexOf(day) ?? -1
  const places = weather?.points.flatMap((p) => (p.days[i] ? [{ ...p, wx: p.days[i] }] : [])) ?? []
  const said = places.map(({ name, wx }) => {
    const s = sky(wx)
    return [name, s && WORDS[s], wx.tmax !== null && `${temp(wx.tmax)} °C`].filter(Boolean).join(' ')
  })
  const highs = places.flatMap(({ wx }) => (wx.tmax === null ? [] : [wx.tmax]))
  const [low, high] = [temp(Math.min(...highs)), temp(Math.max(...highs))]
  return (
    <>
    <svg className="m-country" viewBox={`-8 -8 ${SIZE.width + 16} ${SIZE.height + 16}`} role="img" aria-label={said.join(', ') || 'No forecast yet'}>
      <path d={BORDER} />
      {places.map(({ name, lon, lat, wx }) => {
        const [x, y] = onMinimap([lon, lat])
        return (
          <g key={name} transform={`translate(${x} ${y})`}>
            <title>{name}</title>
            <text className="m-country-icon" y="13">{icon(wx)}</text>
          </g>
        )
      })}
    </svg>
    {highs.length > 0 && <span className="m-country-temp" aria-hidden="true"><Thermometer size={16} />{low === high ? `${low}°` : `${low}° to ${high}°`}</span>}
    </>
  )
}
