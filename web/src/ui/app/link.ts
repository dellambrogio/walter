// What App reads once from the link it was opened with, and its small helpers
import type { BBox, LonLat } from '../../data_providers/swisstopo/api'
import { DEFAULT_LAYERS, type LayerChoice } from '../../layers/overlays'
import type { Activity } from '../activities/activities'
import { readCamera, readHike } from '../shared/deeplink'
import { FEATURES } from '../shared/features'

// The selected stage, the whole route, the filters, the map view and the layers live in the URL hash
// (#stage=1.02&route=1&km=5-15&map=11/46.6/8.1&base=light&ov=trails), so reloads and shared links restore them
const hashParams = () => new URLSearchParams(window.location.hash.slice(1))
export const LINK = hashParams() // as the page was opened
export const LINK_CAMERA = readCamera(LINK) // a linked view wins over flying to the stage or the route
// A hike someone shared (#hike=…): opened to be drawn, unsaved, until it's saved to this browser's My Hikes
export const SHARED_HIKE = FEATURES.drawHike ? readHike(LINK) : null
// A link that opens straight into the Flyover (#mode=preview with a stage, trail, hike or cycling, mountain bike or skating route): once its route is in (R19)
export const LINK_PREVIEW = FEATURES.preview && LINK.get('mode') === 'preview'
export const pointsBox = (points: LonLat[]): BBox => {
  const lons = points.map((p) => p[0])
  const lats = points.map((p) => p[1])
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)]
}
/** The overlays on, and those an activity turns on when first chosen (a sport's routes) */
const withActivityOverlays = (activity: Activity, overlays: string[]) => [...new Set([...overlays, ...(activity.overlays ?? [])])]
/** An activity's layers before any choice is kept: the default ones on its own base map, with the routes it turns on */
export const activityDefaults = (activity: Activity): LayerChoice => ({ ...DEFAULT_LAYERS, base: activity.baseMap ?? DEFAULT_LAYERS.base, overlays: withActivityOverlays(activity, DEFAULT_LAYERS.overlays) })
export const overlaps = ([w1, s1, e1, n1]: BBox, [w2, s2, e2, n2]: BBox) => w1 <= e2 && w2 <= e1 && s1 <= n2 && s2 <= n1
