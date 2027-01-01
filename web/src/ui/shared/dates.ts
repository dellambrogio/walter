// Dates as the app uses them: YYYY-MM-DD, in Swiss time

/** Today in Switzerland */
export const todayIso = (now = new Date()) => now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })

/** The hour it is in Switzerland, in minutes since midnight, as the dock's Time has it (whole hours) */
export const nowHour = (now = new Date()) => Number(now.toLocaleTimeString('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', hourCycle: 'h23' }).slice(0, 2)) * 60

/** "08:30" -> minutes since midnight */
export function minutesOfClock(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

/** "Wed 30 Dec", for a button */
export const shortDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')

/** "Wed 30 December" */
export const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'long' }).replace(',', '')
