// Sunrise, sunset and where the sun is, for a day and a place, in Swiss local time, from NOAA's solar equations (good
// to a minute or two). Times are minutes since midnight of the day, like clock.ts.

/** Where the map's light is reckoned: the middle of Switzerland (the sun is a few minutes off at the borders at most) */
export const SWISS_MIDDLE = { lat: 46.8, lon: 8.23 }

type MaybePlace = { lat?: number | null; lon?: number | null } | null

/** Where to reckon sunrise and sunset: a stop by the trail, else the middle of Switzerland (a few minutes off at most) */
export function sunPlace(start: MaybePlace, end: MaybePlace): { lat: number; lon: number } {
  const stop = [start, end].find((s) => s?.lat != null && s.lon != null)
  return stop ? { lat: stop.lat!, lon: stop.lon! } : SWISS_MIDDLE
}

const RAD = Math.PI / 180
const ZENITH = 90.833 // the sun's upper edge on the horizon, refraction included

/** Minutes since midnight in Zurich of an instant, counted from `day` */
function zurichMinutes(ms: number, day: string): number {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms))
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  const minutes = Number(get('hour')) * 60 + Number(get('minute'))
  return `${get('year')}-${get('month')}-${get('day')}` === day ? minutes : minutes + 1440
}

/** The equation of time (minutes) and the sun's declination (radians), `ms` after the start of the year */
function orbit(year: number, ms: number) {
  const g = ((2 * Math.PI) / 365) * ((ms - Date.UTC(year, 0, 1)) / 86_400_000) // fractional year
  const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g)
  return { eqTime, decl }
}

/** Sunrise and sunset on `day` ("YYYY-MM-DD") at lat/lon, as minutes since midnight Swiss time; null in polar day or night */
export function sunTimes(day: string, lat: number, lon: number): { rise: number; set: number } | null {
  const year = Number(day.slice(0, 4))
  const noonUtc = Date.UTC(year, Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)), 12)
  const { eqTime, decl } = orbit(year, noonUtc)
  const cosHa = Math.cos(ZENITH * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) - Math.tan(lat * RAD) * Math.tan(decl)
  if (cosHa < -1 || cosHa > 1) return null
  const ha = Math.acos(cosHa) / RAD // degrees
  const midnightUtc = noonUtc - 12 * 3_600_000
  const at = (utcMinutes: number) => zurichMinutes(midnightUtc + utcMinutes * 60_000, day)
  return { rise: at(720 - 4 * (lon + ha) - eqTime), set: at(720 - 4 * (lon - ha) - eqTime) }
}

/** The instant of `minutes` since midnight Swiss time on `day` */
function zurichInstant(day: string, minutes: number): number {
  const wall = Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) + minutes * 60_000
  let ms = wall - 3_600_000 // CET; then corrected by what Zurich's clock says (CEST)
  for (let i = 0; i < 2; i++) ms -= (zurichMinutes(ms, day) - minutes) * 60_000
  return ms
}

/** Where the sun is at `minutes` Swiss time on `day`: azimuth in degrees clockwise from north, altitude above the horizon */
export function sunPosition(day: string, minutes: number, lat: number, lon: number): { azimuth: number; altitude: number } {
  const ms = zurichInstant(day, minutes)
  const { eqTime, decl } = orbit(Number(day.slice(0, 4)), ms)
  const utcMinutes = (((ms / 60_000) % 1440) + 1440) % 1440
  const ha = ((utcMinutes + eqTime + 4 * lon) / 4 - 180) * RAD // hour angle
  const phi = lat * RAD
  const altitude = Math.asin(Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(ha)) / RAD
  const fromSouth = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi)) / RAD
  return { azimuth: (fromSouth + 180 + 360) % 360, altitude }
}
