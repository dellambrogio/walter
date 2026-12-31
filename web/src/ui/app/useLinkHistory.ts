// The browser's history and the link: Back closes the panel or leaves the Flyover, and the address always has what's open
import { useEffect, useRef } from 'react'
import type { LayerChoice } from '../../layers/overlays'
import type { Activity } from '../activities/activities'
import { writeParams, type Filters } from '../search/filters'
import { writeRideParams } from '../search/rideFilters'
import { writeTrailParams } from '../search/trailFilters'
import { isOwnState, ownState, writeCamera, writeHike, writeLayers, type Camera } from '../shared/deeplink'

interface Options {
  panelOpen: boolean
  /** Stable (useCallback) */
  closePanel: () => void
  previewing: boolean
  stopPreview: () => void
  // What the link holds; the address is written again when any of it changes
  selected: { id: string; back?: boolean } | null
  trailId: string | null
  rideId: string | null
  /** From its end to its start */
  rideBack: boolean
  routeShown: string | null
  filters: Filters
  /** The trail list's, where an activity lists trails; else null */
  trailFilters: Parameters<typeof writeTrailParams>[0] | null
  /** The routes' list's, where an activity lists them; else null */
  rideFilters: Parameters<typeof writeRideParams>[0] | null
  camera: Camera | null
  layers: LayerChoice
  activity: Activity
  /** One of My Hikes being previewed */
  previewHike: Parameters<typeof writeHike>[0] | null
}

export function useLinkHistory({
  panelOpen, closePanel, previewing, stopPreview,
  selected, trailId, rideId, rideBack, routeShown, filters, trailFilters, rideFilters, camera, layers, activity, previewHike,
}: Options) {
  // Back (a phone's back gesture or button, or the browser's) closes the route panel instead of leaving the site:
  // an open panel has a history entry of its own, dropped again when the panel is closed in the page.
  // Declared before the URL effect below, so the stage goes into the panel's entry and not the one before it.
  // (The back is a tick late, so an effect run again straight away, as StrictMode does, can call it off.)
  const pendingBack = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (!panelOpen) return
    window.clearTimeout(pendingBack.current)
    if (!window.history.state?.panel) {
      // The entry under it marked as ours first: opened from a link (#stage=…), the page's own entry has no mark yet
      // (the URL effect below runs after this one), and Back onto it would reload the page, the panel open again
      window.history.replaceState(ownState(window.history.state), '', window.location.href)
      window.history.pushState(ownState(null, { panel: true }), '', window.location.href)
    }
    const onBack = (e: PopStateEvent) => {
      if (!isOwnState(e.state)) return // a link opened in this tab: the page loads it afresh (below)
      if (e.state.panel) return // back onto the panel's own entry, from one above it (the Flyover's): the panel stays
      closePanel()
    }
    window.addEventListener('popstate', onBack)
    return () => {
      window.removeEventListener('popstate', onBack)
      pendingBack.current = window.setTimeout(() => window.history.state?.panel && window.history.back()) // closed in the page
    }
  }, [panelOpen, closePanel])

  // Back leaves the Flyover (R4): it has a history entry of its own above the panel's, dropped again when it's left in
  // the page (×, Escape, its route closed). Declared before the URL effect, so mode=preview goes into that entry.
  const stopPreviewRef = useRef(stopPreview)
  useEffect(() => {
    stopPreviewRef.current = stopPreview
  })
  useEffect(() => {
    if (!previewing) return
    window.history.pushState(ownState(null, { preview: true }), '', window.location.href)
    const onBack = (e: PopStateEvent) => {
      if (isOwnState(e.state) && !e.state.preview) stopPreviewRef.current()
    }
    window.addEventListener('popstate', onBack)
    return () => {
      window.removeEventListener('popstate', onBack)
      if (window.history.state?.preview) window.history.back()
    }
  }, [previewing])

  const url = useRef('')
  useEffect(() => {
    const params = new URLSearchParams()
    if (selected) params.set('stage', selected.id)
    if (selected?.back) params.set('rev', '1')
    if (trailId) params.set('trail', trailId)
    if (rideId) params.set('ride', rideId)
    if (rideId && rideBack) params.set('rev', '1')
    if (routeShown) params.set('route', routeShown)
    // Previewing one of My Hikes: the hike itself in the link, as its share link has it (R19)
    if (previewHike) writeHike(previewHike, params)
    writeParams(filters, params)
    if (trailFilters) writeTrailParams(trailFilters, params)
    if (rideFilters) writeRideParams(rideFilters, params)
    if (camera) writeCamera(camera, params)
    writeLayers(layers, params)
    params.set('activity', activity.id)
    if (previewing) params.set('mode', 'preview')
    const hash = params.toString().replaceAll('%2C', ',').replaceAll('%2F', '/') // readable: fit=easy,medium map=11/46.6/8.1
    url.current = hash ? `#${hash}` : window.location.pathname
    window.history.replaceState(ownState(window.history.state), '', url.current)
  }, [selected, trailId, rideId, rideBack, routeShown, filters, trailFilters, rideFilters, camera, layers, activity, previewing, previewHike])
  // Back to the entry before the panel: it still has the filters as they were then, so write the current ones.
  // A link typed or pasted into this tab's address bar (#route=1&stage=1.05) is a new entry with no state: the
  // page is read once, at load, so it's loaded afresh, as the link would be in a new tab
  useEffect(() => {
    const rewrite = (e: PopStateEvent) => {
      if (!isOwnState(e.state)) return window.location.reload()
      window.history.replaceState(ownState(window.history.state), '', url.current)
    }
    window.addEventListener('popstate', rewrite)
    return () => window.removeEventListener('popstate', rewrite)
  }, [])
}
