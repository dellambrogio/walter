import { DIRECTIONS, type Direction } from '../../layers/neighbours'

/** Where one can go from here, each way; null where there's nothing */
export type AroundHere = Record<Direction, { name: string; distance_m: number; go: () => void } | null>

export const NAMES: Record<Direction, string> = { north: 'North', east: 'East', south: 'South', west: 'West' }
export const ARROWS: Record<Direction, string> = { north: '↑', east: '→', south: '↓', west: '←' }
export const kmText = (m: number) => `${(m / 1000).toFixed(m < 9950 ? 1 : 0)} km`

/** The closest each way in one row to swipe, the nearest first */
export function Nearby({ around, what }: { around: AroundHere; what: string }) {
  const stops = DIRECTIONS.flatMap((d) => (around[d] ? [{ d, ...around[d] }] : [])).sort((a, b) => a.distance_m - b.distance_m)
  if (!stops.length) return null
  return (
    <div className="nearby" role="group" aria-label={`The closest ${what} each way`}>
      {stops.map(({ d, name, distance_m, go }) => (
        <button key={d} type="button" onClick={go}>
          <strong>{name}</strong>
          <span><span aria-hidden="true">{ARROWS[d]}</span> {NAMES[d]} · {kmText(distance_m)}</span>
        </button>
      ))}
    </div>
  )
}
