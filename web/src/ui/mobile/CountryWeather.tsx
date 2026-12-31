// A day's weather over Switzerland at a glance: its outline with an icon and the day's highest temperature in a few places (MeteoSwiss's forecast)

import { useEffect, useState } from 'react'
import { fetchCountryWeather, type WeatherPoints } from '../../data_providers/meteoswiss/api'
import { icon, sky, temp, type Sky } from '../../data_providers/meteoswiss/weather'
import { BORDER, onMinimap, SIZE } from '../panels/switzerland'

const WORDS: Record<Sky, string> = { sun: 'sunny', partly: 'partly sunny', cloud: 'cloudy', rain: 'rain', snow: 'snow' }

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

export function CountryWeather({ weather, day }: { weather: WeatherPoints | null; day: string }) {
  const i = weather?.dates.indexOf(day) ?? -1
  const places = weather?.points.flatMap((p) => (p.days[i] ? [{ ...p, wx: p.days[i] }] : [])) ?? []
  const said = places.map(({ name, wx }) => {
    const s = sky(wx)
    return [name, s && WORDS[s], wx.tmax !== null && `${temp(wx.tmax)} °C`].filter(Boolean).join(' ')
  })
  return (
    <svg className="m-country" viewBox={`-8 -8 ${SIZE.width + 16} ${SIZE.height + 22}`} role="img" aria-label={said.join(', ') || 'No forecast yet'}>
      <path d={BORDER} />
      {places.map(({ name, lon, lat, wx }) => {
        const [x, y] = onMinimap([lon, lat])
        return (
          <g key={name} transform={`translate(${x} ${y})`}>
            <title>{name}</title>
            {wx.tmax !== null && <text className="m-country-temp" y="27">{temp(wx.tmax)}°</text>}
            <text className="m-country-icon" y="2">{icon(wx)}</text>
          </g>
        )
      })}
    </svg>
  )
}
