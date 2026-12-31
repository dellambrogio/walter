// What's left of Conditions with its panel hidden: which weather the map shows, and for when. A tap brings the panel back, × turns it all off.

import { X } from 'lucide-react'
import { itemTile } from '../dock/tiles'
import { todayIso } from '../shared/dates'
import { labelText, NAMES, type Condition, type MapWeather, type MapWeatherChoice } from './mapWeather'

type Props = { kinds: Condition[]; value: MapWeatherChoice; shown: MapWeather; onOpen: () => void; onOff: () => void }

export function WeatherLabel({ kinds, value, shown, onOpen, onOff }: Props) {
  const text = labelText({ ...value, conditions: value.conditions.filter((id) => kinds.includes(id)) }, shown, (id) => NAMES[id] ?? itemTile(id).label, todayIso())
  return (
    <div className="m-weather-label" role="group" aria-label="Conditions on the map">
      <button type="button" title="Show the conditions" onClick={onOpen}>{text}</button>
      <button type="button" className="off" aria-label="Turn off the conditions" title="Turn off" onClick={onOff}><X size={18} aria-hidden="true" /></button>
    </div>
  )
}
