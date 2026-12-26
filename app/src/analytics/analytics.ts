// How many people use Walter, and what they use: counted by Umami Cloud (umami.is), without cookies. Walter posts to it
// itself, with no script of theirs, so what's sent is only what's here: that Walter was opened, and the names of the
// features used (FeatureUse, a closed list), each once a visit. Never a station, a hike's name or line, a search, an
// address or what's in a link. Umami works out the visitor from the IP address and the browser (a hash that changes
// every month), keeping no IP address.
//
// Counted on the site only, not in dev, and not for someone who switched it off (Data → User data) or whose browser asks
// not to be tracked (Do Not Track).

/** Walter's id in Umami (Settings → Websites → Website ID): public, not a secret. '': nothing is counted */
export const WEBSITE_ID: string = 'e97399e3-6b61-4bab-928e-d0e2c2c0bc25'
const SITE = 'heywalter.ch'
const ENDPOINT = 'https://gateway.umami.is/api/send'

/** What can be counted. An activity, layer or base map only by Walter's own ids: a custom activity is just "custom" */
export type FeatureUse =
  | `Activity: ${string}`
  | `Layer: ${string}`
  | `Base map: ${string}`
  | 'Hike: stage'
  | 'Hike: trail'
  | 'Hike: my hike'
  | 'Plan'
  | 'Preview'
  | 'Panorama'
  | 'My Hikes'
  | 'Draw'

const OFF_KEY = 'walter.analytics-off'
const EVENT = 'walter-analytics'

/** Whether the visitor lets Walter count: yes, until switched off */
export function loadCounting(): boolean {
  try {
    return localStorage.getItem(OFF_KEY) === null
  } catch {
    return false // storage blocked: a "no" couldn't be kept, so none is assumed
  }
}

export function saveCounting(on: boolean): void {
  if (on) localStorage.removeItem(OFF_KEY)
  else localStorage.setItem(OFF_KEY, 'true')
  window.dispatchEvent(new Event(EVENT))
}

/** Calls `listener` whenever the switch changes (for useSyncExternalStore) */
export function onCountingChange(listener: () => void): () => void {
  window.addEventListener(EVENT, listener)
  return () => window.removeEventListener(EVENT, listener)
}

/** The browser's own "don't track me" */
export const doNotTrack = (): boolean => navigator.doNotTrack === '1'

let day = '' // the visit's: Walter left open until another day is a new visit
const counted = new Set<FeatureUse>()

/** Counts the visit, once a day while Walter is open, and each of `uses` not yet counted in it */
export function countUse(uses: FeatureUse[], websiteId: string = WEBSITE_ID): void {
  if (!websiteId || window.location.hostname !== SITE || doNotTrack() || !loadCounting()) return
  const today = new Date().toDateString()
  if (day !== today) {
    day = today
    counted.clear()
    send(websiteId)
  }
  for (const use of uses) {
    if (counted.has(use)) continue
    counted.add(use)
    send(websiteId, use)
  }
}

/** One count: the visit without a name, else the feature's. The address is always "/": the real one holds the hike and the map's place */
function send(website: string, name?: FeatureUse): void {
  fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'event', payload: { website, hostname: SITE, url: '/', ...(name && { name }) } }),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
  }).catch(() => {}) // offline, or blocked: not counted, and nobody needs to know
}
