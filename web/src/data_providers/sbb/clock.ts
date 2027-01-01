// Times of day for the trip planner, as minutes since midnight of the planned day

/** "2026-10-31T08:10:00+01:00" -> minutes since midnight of `day` (the API sends Swiss local time); after midnight runs past 24:00 */
export function minutesOf(iso: string, day: string): number {
  const minutes = Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16))
  return iso.slice(0, 10) === day ? minutes : minutes + 1440
}

export const hhmm = (minutes: number) =>
  `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

/** "2026-12-08", "07:35" in Switzerland -> epoch ms, wherever the browser is */
export function swissTime(date: string, at: string): number {
  const [y, m, d] = date.split('-').map(Number)
  const [h, min] = at.split(':').map(Number)
  const asUtc = Date.UTC(y, m - 1, d, h, min)
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Zurich', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(new Date(asUtc))
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const swissAsUtc = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'))
  return asUtc - (swissAsUtc - asUtc) // Swiss time is UTC + that offset
}
