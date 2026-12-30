import type { Trip } from '../../data_providers/sbb/api'
import { legName } from './legs'

/** The legs of a public transport trip: departure time (and delay), line, where to */
export function TripLegs({ trip }: { trip: Trip }) {
  return (
    <ol className="trip">
      {trip.legs.map((leg, i) => (
        <li key={i} className={leg.mode === 'WALK' ? 'walk' : undefined}>
          <span className="leg-time">
            {leg.depart}
            {!!leg.delay && <span className="err"> +{leg.delay}′</span>}
          </span>
          <span>
            <strong>{legName(leg)}</strong> {leg.mode === 'WALK' ? 'to' : '→'} {leg.to}
          </span>
        </li>
      ))}
    </ol>
  )
}

