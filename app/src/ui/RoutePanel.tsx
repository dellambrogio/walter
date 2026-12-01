import { useCallback, useRef, useState } from 'react'
import { fetchConnections } from '../data_providers/sbb/api'
import { formatHours } from './format'
import type { StageDetail } from '../data_providers/swissmobility/api'
import type { Weather } from '../data_providers/meteoswiss/api'
import { ElevationProfile } from './ElevationProfile'
import { levelColor, levelLabel } from './levels'
import { TripPlanner, type FetchConnections } from './TripPlanner'
import { dayFor } from '../data_providers/meteoswiss/weather'
import { WeatherSection } from './WeatherSection'
import { Section } from './Section'

type Props = {
  stage: StageDetail | null
  stationKm: number | null
  originName: string | null
  weather: Weather | null
  wxDay: string // highlighted forecast day
  loading: boolean
  error: string | null
  onClose: () => void
  onSelect: (id: string) => void
  onShowRoute: () => void
  onSettings: () => void
  onDay: (day: string) => void // choose the hiking day
}

export function RoutePanel({ stage, stationKm, originName, weather, wxDay, loading, error, onClose, onSelect, onShowRoute, onSettings, onDay }: Props) {
  // Phone: the bottom sheet folds down to a peek (name and stops) to show more map; a new hike opens it full
  const [peek, setPeek] = useState(false)
  const [peekFor, setPeekFor] = useState(stage?.id)
  if (stage?.id !== peekFor) {
    setPeekFor(stage?.id)
    setPeek(false)
  }
  const dragY = useRef<number | null>(null)
  return (
    <aside className={`panel${peek ? ' peek' : ''}`} aria-live="polite">
      <button
        className="sheet-handle"
        aria-label={peek ? 'Show details' : 'Show more map'}
        aria-expanded={!peek}
        onPointerDown={(e) => (dragY.current = e.clientY)}
        onClick={(e) => {
          // a swipe sets the state by its direction, a tap toggles it
          const dy = dragY.current === null ? 0 : e.clientY - dragY.current
          dragY.current = null
          const next = dy > 20 ? true : dy < -20 ? false : !peek
          if (next) e.currentTarget.parentElement?.scrollTo({ top: 0 }) // the peek shows the name, not where the sheet was scrolled to
          setPeek(next)
        }}
      />
      <button className="close" onClick={onClose} aria-label="Close details">
        ×
      </button>
      {error && <p className="err">Could not load the stage ({error}).</p>}
      {!stage && loading && <p className="muted">Loading…</p>}
      {stage && <Details stage={stage} stationKm={stationKm} originName={originName} weather={weather} wxDay={wxDay} onSelect={onSelect} onShowRoute={onShowRoute} onSettings={onSettings} onDay={onDay} />}
    </aside>
  )
}

function Details({
  stage,
  stationKm,
  originName,
  weather,
  wxDay,
  onSelect,
  onShowRoute,
  onSettings,
  onDay,
}: Pick<Props, 'stationKm' | 'originName' | 'weather' | 'wxDay' | 'onSelect' | 'onShowRoute' | 'onSettings' | 'onDay'> & { stage: StageDetail }) {
  const { route } = stage
  const color = levelColor(route.level)
  const connections = useCallback<FetchConnections>(
    (date, pauseMin, backAfter, signal) => fetchConnections(stage.id, date, pauseMin, backAfter, signal),
    [stage.id],
  )
  const forecast = useCallback((day: string) => dayFor(weather, stage.id, day), [weather, stage.id])
  return (
    <>
      <p className="eyebrow">
        <span className="swatch" style={{ background: color }} />
        {levelLabel(route.level)} route {route.nr}
        {stage.nr > 0 && <span> · stage {stage.nr} of {route.stage_count}</span>}
      </p>
      <Section className="route-head" title={route.name}>
        <p className="stage-line">
          {stage.from_name} → {stage.to_name}
        </p>
        <dl className="stats">
          <div>
            <dt>Distance</dt>
            <dd>{stage.km} km</dd>
          </div>
          <div title={`back ${formatHours(stage.time_back_h)}`}>
            <dt>Time</dt>
            <dd>{formatHours(stage.time_h)}</dd>
          </div>
          <div>
            <dt>Ascent</dt>
            <dd>↑{stage.ascent.toLocaleString('de-CH')} m</dd>
          </div>
          <div>
            <dt>Descent</dt>
            <dd>↓{stage.descent.toLocaleString('de-CH')} m</dd>
          </div>
        </dl>
        <p className="stats-more muted">
          Back {formatHours(stage.time_back_h)} · fitness {stage.fitness} · technique {stage.technique}
          {stationKm !== null && ` · ${Math.round(stationKm)} km from ${originName ?? 'station'} (straight line)`}
        </p>
      </Section>

      <Section title="Elevation">
        <ElevationProfile stepM={stage.profile.step_m} elevations={stage.profile.elevations} color={color} />
      </Section>

      {weather?.stages[stage.id] && (
        <WeatherSection weather={weather.stages[stage.id]} dates={weather.dates} run={weather.run} highlight={wxDay} />
      )}

      {!originName && <StationHint onSettings={onSettings} />}
      {originName && (
        <TripPlanner
          planKey={`stage:${stage.id}`}
          hike={stage}
          fetchConnections={connections}
          forecast={forecast}
          date={wxDay}
          originName={originName}
          onDate={onDay}
        />
      )}

      {(stage.prev || stage.next) && (
        <nav className="neighbours">
          {stage.prev ? (
            <button onClick={() => onSelect(stage.prev!.id)} title={`${stage.prev.from_name} → ${stage.prev.to_name}`}>
              ← Stage {stage.prev.nr}
            </button>
          ) : (
            <span />
          )}
          {stage.next && (
            <button onClick={() => onSelect(stage.next!.id)} title={`${stage.next.from_name} → ${stage.next.to_name}`}>
              Stage {stage.next.nr} →
            </button>
          )}
        </nav>
      )}

      <div className="actions">
        {route.stage_count > 1 && <button onClick={onShowRoute}>Show whole route</button>}
        <a href={stage.url} target="_blank" rel="noreferrer">
          schweizmobil.ch ↗
        </a>
      </div>
    </>
  )
}

/** Shown instead of the trip planner until a start station is chosen */
export function StationHint({ onSettings }: { onSettings: () => void }) {
  return (
    <section className="station-hint">
      <h3>🚆 Public transport</h3>
      <p>Choose your start station to see trains and buses there and back, on any day.</p>
      <button onClick={onSettings}>Choose start station</button>
    </section>
  )
}
