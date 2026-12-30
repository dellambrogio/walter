// The layers with no forecast for the hiking day: greyed out in the Layers drawer and the dock's Weather folder, each
// with why. Snow depth isn't one of them: past its model's days its stations' measurements still show.

/** Each forecast layer's days (YYYY-MM-DD, in order); null: no forecast at all; undefined: not loaded (yet) */
export type ForecastDays = Record<string, string[] | null | undefined>

/** The layers that can't show the day, by id, with why ("Until Sun 27 Dec"); one still loading isn't in it */
export type Unavailable = Record<string, string>

const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

export function unavailableLayers(days: ForecastDays, day: string): Unavailable {
  const out: Unavailable = {}
  for (const [layer, covered] of Object.entries(days)) {
    if (covered === undefined || covered?.includes(day)) continue
    const last = covered?.at(-1)
    out[layer] = !last ? 'No forecast' : day > last ? `Until ${dayName(last)}` : 'No forecast for this day'
  }
  return out
}
