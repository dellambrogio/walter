import { useMemo, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { dayHours, HIKING, type DayWeather, type StageWeather } from '../../data_providers/meteoswiss/api'
import { icon, temp } from '../../data_providers/meteoswiss/weather'
import { BottomSheet } from '../mobile/BottomSheet'
import { Choice } from '../mobile/MenuRows'
import { WeatherFigures } from '../mobile/WayWeather'
import { dayName, todayIso } from '../shared/dates'
import { useHours } from './useHours'

const nameOf = (date: string) => (date === todayIso() ? 'Today' : dayName(date))
const inShort = (d: DayWeather | null | undefined) =>
  d ? [d.tmin !== null && d.tmax !== null && `${temp(d.tmin)}…${temp(d.tmax)} °C`, d.precip_mm !== null && (d.precip_mm < 0.1 ? 'dry' : `${d.precip_mm.toFixed(1)} mm`)].filter(Boolean).join(' · ') : 'No forecast'

/** MeteoSwiss's forecast at the nearest forecast point: the hiking day (today without one), which opens the next days to
 *  pick another (`onDay`), and its figures over the hours one hikes. Hour by hour it's in the planned day (DayStrip) */
export function WeatherSection({ weather, dates, highlight, onDay }: { weather: StageWeather; dates: string[]; highlight: string; onDay?: (day: string) => void }) {
  const [open, setOpen] = useState(false)
  const file = useHours(weather.point_key)
  const shown = highlight || todayIso()
  const day = weather.days[dates.indexOf(shown)]
  const hours = useMemo(() => (file ? dayHours(file, weather, shown, { date: '', hour: 0 }).filter((h) => h.hour >= HIKING.from && h.hour < HIKING.to) : []), [file, weather, shown])
  const days = dates.flatMap((date, i) => (date >= todayIso() ? [{ value: date, label: `${weather.days[i] ? `${icon(weather.days[i])} ` : ''}${nameOf(date)}`, title: inShort(weather.days[i]) }] : []))
  return (
    <section className="m-outing" aria-label="Weather">
      <h3>Weather</h3>
      <button type="button" className="m-dayfield" aria-haspopup="dialog" disabled={!onDay} onClick={() => setOpen(true)}>
        {day && <i>{icon(day)}</i>}
        <span><strong>{nameOf(shown)}</strong><span>{inShort(day)}</span></span>
        {onDay && <ChevronRight size={20} aria-hidden="true" />}
      </button>
      <WeatherFigures hours={hours} day={day} />
      {open && (
        <BottomSheet title="Which day?" onClose={() => setOpen(false)}>
          <Choice label="Which day?" value={shown} options={days} onPick={(date) => { setOpen(false); onDay?.(date) }} />
        </BottomSheet>
      )}
    </section>
  )
}
