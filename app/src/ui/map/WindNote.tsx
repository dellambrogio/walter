import { useState } from 'react'
import { windNote, windSource, type WindHour, type WindIndex } from '../../data_providers/meteoswiss/api'
import { GUST_BANDS } from '../../layers/wind'

/** While the Wind layer is on: the day and hour shown and the gusts' colours; tap for the source. Over the fog's note
 *  when both are on. */
export function WindNote({ index, day, hour, raised }: { index: WindIndex | null; day: string; hour: WindHour | null; raised: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <button type="button" className={`fog-note wind-note${raised ? ' raised' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>
      <span>{windNote(index, day, hour)}</span>
      {hour && (
        <span className="wind-legend" aria-label="Gusts, km/h">
          Gusts
          {GUST_BANDS.slice(1).map(([from, color]) => (
            <span key={from} className="wind-legend-band">
              <span className="wind-legend-swatch" style={{ background: color ?? undefined }} />
              {from}
            </span>
          ))}
          km/h
        </span>
      )}
      {open && <span className="fog-note-source">{index ? windSource(index) : 'Source: MeteoSwiss (ICON-CH1)'}</span>}
    </button>
  )
}
