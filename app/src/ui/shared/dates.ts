// Dates as the app uses them: YYYY-MM-DD, in Swiss time

/** Today in Switzerland */
export const todayIso = (now = new Date()) => now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })

/** The hour it is in Switzerland, in minutes since midnight, as the dock's Time has it (whole hours) */
export const nowHour = (now = new Date()) => Number(now.toLocaleTimeString('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', hourCycle: 'h23' }).slice(0, 2)) * 60

/** Tomorrow in Switzerland */
export function tomorrowIso(now = new Date()): string {
  const d = new Date(`${todayIso(now)}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

/** The next date on a weekday (0 Sunday … 6 Saturday), today included */
export function nextWeekday(weekday: number, now = new Date()): string {
  const d = new Date(`${todayIso(now)}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + ((weekday - d.getUTCDay() + 7) % 7))
  return d.toISOString().slice(0, 10)
}

/** The weekdays as the settings list them, Monday first */
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0].map((d) => ({
  day: d,
  name: new Date(Date.UTC(2024, 0, 7 + d)).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }), // 7 Jan 2024 was a Sunday
}))

/** "08:30" -> minutes since midnight */
export function minutesOfClock(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

/** "Wed 30 December" */
export const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'long' }).replace(',', '')
