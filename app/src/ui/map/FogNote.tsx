import { useState } from 'react'
import { fogNote, fogSource, type FogHour, type FogIndex } from '../../data_providers/meteoswiss/api'

/** While the Fog layer is on: the fog top on the Plateau, for the day and hour shown; tap for the source */
export function FogNote({ index, day, hour }: { index: FogIndex | null; day: string; hour: FogHour | null }) {
  const [open, setOpen] = useState(false)
  return (
    <button type="button" className="fog-note" aria-expanded={open} onClick={() => setOpen(!open)}>
      <span>{fogNote(index, day, hour)}</span>
      {open && <span className="fog-note-source">{index ? fogSource(index) : 'Source: MeteoSwiss (ICON-CH1)'}</span>}
    </button>
  )
}
