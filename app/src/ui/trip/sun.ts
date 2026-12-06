// Sunrise and sunset for a day and a place, in Swiss local time, from NOAA's sunrise equation (good to a minute or
// two, enough for a hiking plan). Times are minutes since midnight of the day, like clock.ts.

const RAD = Math.PI / 180
const ZENITH = 90.833 // the sun's upper edge on the horizon, refraction included

/** Minutes since midnight in Zurich of an instant, counted from `day` */
function zurichMinutes(ms: number, day: string): number {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms))
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  const minutes = Number(get('hour')) * 60 + Number(get('minute'))
  return `${get('year')}-${get('month')}-${get('day')}` === day ? minutes : minutes + 1440
}

/** Sunrise and sunset on `day` ("YYYY-MM-DD") at lat/lon, as minutes since midnight Swiss time; null in polar day or night */
export function sunTimes(day: string, lat: number, lon: number): { rise: number; set: number } | null {
  const noonUtc = Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)), 12)
  const doy = (noonUtc - Date.UTC(Number(day.slice(0, 4)), 0, 1)) / 86_400_000
  const g = ((2 * Math.PI) / 365) * doy // fractional year at noon
  const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g)
  const cosHa = Math.cos(ZENITH * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) - Math.tan(lat * RAD) * Math.tan(decl)
  if (cosHa < -1 || cosHa > 1) return null
  const ha = Math.acos(cosHa) / RAD // degrees
  const midnightUtc = noonUtc - 12 * 3_600_000
  const at = (utcMinutes: number) => zurichMinutes(midnightUtc + utcMinutes * 60_000, day)
  return { rise: at(720 - 4 * (lon + ha) - eqTime), set: at(720 - 4 * (lon - ha) - eqTime) }
}
