// What is measured and how two runs compare: shared by the runner, the database and the page (../ui/), so it uses
// nothing of Node's.

/** What is measured: the app as it opens from a link, in a fresh browser. `day` (YYYY-MM-DD): one the forecasts cover */
export const SCENARIOS = {
  'hiking-2d': { about: 'Hiking, 2D, light base map', hash: () => '#map=7.3/46.8/8.23&base=light&activity=hiking' },
  'hiking-3d-weather': { about: 'Hiking, 3D, snow depth, fog and weather for tomorrow', hash: (day) => `#wxd=${day}&map=8.5/46.6/8.2/20/60&base=winter&ov=snow,fog,weather&3d=1&activity=hiking` },
  'xcski-3d': { about: 'Cross-country skiing, 3D, ski trails and wind', hash: () => '#map=8.5/46.6/8.2/0/60&base=winter&ov=xcski,wind&3d=1&activity=xcski' },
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
  { key: 'heapMB', label: 'JS heap', unit: 'MB', group: 'Running', about: 'the most of its two readings, after loading and after moving' },
  { key: 'fpsIdle', label: 'Idle', unit: 'fps', higher: true, group: 'Running', about: 'frame rate with the map still' },
  { key: 'fps', label: 'Moving', unit: 'fps', higher: true, group: 'Running', about: 'frame rate while the camera turns, pans and zooms (7.5 s)' },
  { key: 'p95Ms', label: '95th percentile frame', unit: 'ms', group: 'Running', about: '95 % of the frames then took less' },
  { key: 'worstMs', label: 'Worst frame', unit: 'ms', group: 'Running', about: 'the slowest frame then' },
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

/** The run a run compares with: the last finished one before it of the same target, platform and GPU that measured
 *  all of its scenarios. `runs` in any order */
export function previousOf(run, runs) {
  const names = Object.keys(run.scenarios)
  return runs
    .filter((r) => r.state === 'done' && r.id < run.id && r.target === run.target && r.platform === run.platform && r.gpu === run.gpu && names.every((n) => r.scenarios[n]))
    .reduce((last, r) => (!last || r.id > last.id ? r : last), null)
}
