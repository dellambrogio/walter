// What is measured and how two runs compare: shared by the runner, the database and the page (../ui/), so it uses
// nothing of Node's.

const ROUTE = '#stage=831.00&map=12.6/47.04/8.5/0/60&base=light&ov=wildlife,dogs,trails&3d=1&activity=hiking'

const MAP = '#map=8.5/46.8/8.23&base=light&activity=hiking'

/** What is measured: the app as it opens from a link, in a fresh browser. `day` (YYYY-MM-DD): one the forecasts cover;
 *  `conditions`: those on in the panel Conditions, at 10:00 of that day; `journey`: what's then tapped (journeys.mjs) */
export const SCENARIOS = {
  'hiking-2d': { about: 'Hiking, 2D, light base map', hash: () => '#map=7.3/46.8/8.23&base=light&activity=hiking' },
  'hiking-3d-weather': { about: 'Hiking, 3D, snow depth, fog and weather for tomorrow', hash: () => '#map=8.5/46.6/8.2/20/60&base=winter&ov=trails&3d=1&activity=hiking', conditions: ['snow', 'fog', 'weather'] },
  'xcski-3d': { about: 'Cross-country skiing, 3D, ski trails and wind', hash: () => '#map=8.5/46.6/8.2/0/60&base=winter&ov=xcski&3d=1&activity=xcski', conditions: ['wind'] },
  'route-3d-still': { about: 'A route on the Rigi, 3D, wildlife and guardian dogs', hash: () => ROUTE },
  'sunlight-3d': { about: 'Hiking, 3D, sunlight and fog for tomorrow', hash: () => '#map=8.5/46.6/8.2/20/60&base=light&ov=trails&3d=1&activity=hiking', conditions: ['sunlight', 'fog'] },
  // measured in the Flyover, not on the map: `Idle` and `Busy, still` with it paused, `Moving` as it flies
  flyover: { about: 'The Flyover of that route (CesiumJS), for tomorrow: network quiet is when it was ready to fly', hash: (day) => `${ROUTE}&wxd=${day}&mode=preview`, flyover: true },
  // measured on the page, not on the map: `Moving` is the page scrolling
  'hikes-list': { about: 'The list of hikes: a search, a filter, then scrolled', hash: () => MAP, journey: 'list' },
  'hike-card': { about: "A hike's card, opened from the list, with its details, scrolled", hash: () => MAP, journey: 'card' },
  plan: { about: 'Plan: its suggested hikes, scrolled, then one planned for tomorrow up to Go?, without trains', hash: () => MAP, journey: 'plan' },
}

/** Each number of a result. Lower is better, but for those with `higher`; `div`: shown divided by it */
export const METRICS = [
  { key: 'quietMs', label: 'Network quiet', unit: 's', div: 1000, group: 'Loading', about: 'when the network went quiet after opening the page' },
  { key: 'lcpMs', label: 'Largest paint', unit: 's', div: 1000, group: 'Loading', about: 'when the largest thing on the page was painted' },
  { key: 'readyMs', label: 'Page ready', unit: 's', div: 1000, group: 'Loading', about: 'when the HTML and its scripts had run (DOMContentLoaded)' },
  { key: 'longFrames', label: 'Long frames', unit: '', group: 'Loading', about: 'main-thread frames over 50 ms while loading' },
  { key: 'longestMs', label: 'Longest frame', unit: 'ms', group: 'Loading', about: 'the longest of them' },
  { key: 'blockingMs', label: 'Blocking', unit: 'ms', group: 'Loading', about: 'how long they kept the page from answering' },
  { key: 'appKB', label: 'App', unit: 'kB', group: 'Fetched', about: "the app's own files, compressed" },
  { key: 'dataKB', label: 'Data', unit: 'kB', group: 'Fetched', about: "the app's data, compressed" },
  { key: 'mapKB', label: 'Map', unit: 'kB', group: 'Fetched', about: "the map's tiles and styles, from other sites" },
  { key: 'heapMB', label: 'JS heap', unit: 'MB', group: 'Running', about: 'the most of its two readings, after loading and after moving, garbage included: it varies' },
  { key: 'keptMB', label: 'JS heap kept', unit: 'MB', group: 'Running', about: 'after moving, once the garbage is collected: what the app really holds' },
  { key: 'busyIdle', label: 'Busy, still', unit: '%', group: 'Running', about: "the main thread's time at work with the map, or the page, still" },
  { key: 'busyMoving', label: 'Busy, moving', unit: '%', group: 'Running', about: 'the same while the camera moves, or the page scrolls' },
  { key: 'fpsIdle', label: 'Idle', unit: 'fps', higher: true, group: 'Running', about: 'frame rate with the map, or the page, still' },
  { key: 'fps', label: 'Moving', unit: 'fps', higher: true, group: 'Running', about: 'frame rate while the camera turns, pans and zooms, or the page scrolls (7.5 s)' },
  { key: 'p95Ms', label: '95th percentile frame', unit: 'ms', group: 'Running', about: '95 % of the frames then took less' },
  { key: 'worstMs', label: 'Worst frame', unit: 'ms', group: 'Running', about: 'the slowest frame then' },
  { key: 'answerMs', label: 'Slowest answer', unit: 'ms', group: 'Running', about: 'the longest a tap or a key took to show something, where the scenario has any (16 ms: that or less)' },
]
export const BUNDLE = { key: 'gzipKB', label: 'Bundle', unit: 'kB', group: 'Bundle', about: 'all the built JS and CSS, gzipped' }

/** The middle value (the lower of two), what a scenario's runs come down to */
export function median(xs) {
  const s = xs.filter((x) => x != null).sort((a, b) => a - b)
  return s.length ? s[(s.length - 1) >> 1] : null
}

/** A value as shown, without its unit */
export function show(m, v) {
  if (v == null) return '–'
  const x = v / (m.div ?? 1)
  return m.div ? x.toFixed(2) : String(Math.round(x))
}

/** From one value to another: null if either is missing or the change is within noise (5 %, and one unit or 0.05 s) */
export function change(m, before, now) {
  if (before == null || now == null) return null
  const d = now - before
  if (d === 0 || Math.abs(d) < Math.max(Math.abs(before) * 0.05, m.div ? m.div * 0.05 : 1)) return null
  return { by: d, percent: before ? Math.round((d / before) * 100) : null, better: m.higher ? d > 0 : d < 0 }
}

/** The run a run compares with: of the finished ones before it of the same target, platform and GPU, the last of those
 *  that measured the most of its scenarios. `runs` in any order */
export function previousOf(run, runs) {
  const shared = (r) => Object.keys(run.scenarios).filter((n) => r.scenarios[n]).length
  return runs
    .filter((r) => r.state === 'done' && r.id < run.id && r.target === run.target && r.platform === run.platform && r.gpu === run.gpu && shared(r) > 0)
    .reduce((last, r) => (!last || shared(r) > shared(last) || (shared(r) === shared(last) && r.id > last.id) ? r : last), null)
}
