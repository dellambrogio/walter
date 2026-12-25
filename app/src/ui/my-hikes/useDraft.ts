// The hike in the My Hikes panel: its points, its line along the trails (routed again as they change), its name, undo and
// redo, and keeping it in this browser
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import type * as maplibregl from 'maplibre-gl'
import { RouteFailure, routeTrails, type LonLat, type TrailRoute } from '../../data_providers/swisstopo/api'
import { deleteMyHike, fetchMyHike, saveMyHike, type MyHike } from '../../storage/myHikes'
import { LINK_PREVIEW, SHARED_HIKE } from '../app/link'
import { NO_HISTORY, record, type History, type undo } from './editing'
import { hikeName } from './hikeName'
import type { Draft } from './MyHikesPanel'

interface Options {
  map: RefObject<maplibregl.Map | null>
  onSaved: () => void
  onDeleted: () => void
}

/** A line's ends as a key: the automatic name belongs to them */
const endsKey = (line: number[][]) => JSON.stringify([line[0].slice(0, 2), line[line.length - 1].slice(0, 2)])

export function useDraft({ map, onSaved, onDeleted }: Options) {
  const [draft, setDraft] = useState<Draft | null>(() => SHARED_HIKE && { id: null, ...SHARED_HIKE }) // the hike in the My Hikes panel
  const [editing, setEditing] = useState(!(SHARED_HIKE && LINK_PREVIEW)) // drawing it on the map; a saved hike opens to look at, until its pencil is pressed (a shared one too, opened to preview)
  const drawing = draft !== null && editing
  const [draftRoute, setDraftRoute] = useState<TrailRoute | null>(null)
  const [history, setHistory] = useState<History>(NO_HISTORY) // the draft's points before each change, to undo it
  if (!draft && history !== NO_HISTORY) setHistory(NO_HISTORY) // the draft left: its changes go with it
  const [routing, setRouting] = useState(false)
  const [autoName, setAutoName] = useState<{ key: string; name: string | null } | null>(null) // the draft's name from its ends
  const [planError, setPlanError] = useState<string | null>(null)
  const [failed, setFailed] = useState<{ waypoints: LonLat[]; point?: number; text: string } | null>(null) // these points have no route, and which one can't be reached
  const [retry, setRetry] = useState(0)
  const [saving, setSaving] = useState(false)
  const [savedKey, setSavedKey] = useState('') // the draft as last opened or saved, to tell unsaved changes
  const snappedKey = useRef('') // waypoints that came back snapped from the router: no need to route again
  // The draft's line along the trails, re-routed whenever its waypoints change
  const waypoints = draft?.waypoints
  useEffect(() => {
    if (!waypoints || waypoints.length < 2) return // the panel and the map show no line then
    if (JSON.stringify(waypoints) === snappedKey.current) return setRouting(false) // back to the line there is, maybe while another was asked
    const controller = new AbortController()
    setRouting(true)
    routeTrails(waypoints, controller.signal)
      .then((route) => {
        snappedKey.current = JSON.stringify(route.waypoints)
        setDraftRoute(route)
        setPlanError(null)
        setFailed(null)
        setRouting(false) // here: the new waypoints below re-run this effect, aborting it before .finally()
        setDraft((d) => d && { ...d, waypoints: route.waypoints }) // markers move onto the trails
      })
      .catch((e: Error) => {
        if (e.name === 'AbortError' || controller.signal.aborted) return
        // No line, rather than the one of other points; and undone back to those, it's routed again
        snappedKey.current = ''
        setDraftRoute(null)
        setPlanError(e.message)
        setFailed({ waypoints, point: e instanceof RouteFailure ? e.point : undefined, text: e.message })
      })
      .finally(() => !controller.signal.aborted && setRouting(false))
    return () => controller.abort()
  }, [waypoints, retry])
  // Failed offline: again once online
  const unrouted = failed && failed.waypoints === waypoints ? failed : null
  useEffect(() => {
    if (!unrouted) return
    const again = () => setRetry((n) => n + 1)
    window.addEventListener('online', again)
    return () => window.removeEventListener('online', again)
  }, [unrouted])

  // While a point is dragged: the line routed through where it is now, one route at a time and the latest asked
  // for next, dashed over the line as it was faded; then until the line is routed again after the drop
  const [dragging, setDragging] = useState(false)
  const [dragRoute, setDragRoute] = useState<{ route: TrailRoute; index: number } | null>(null)
  const dragAsk = useRef<{ points: LonLat[]; index: number } | null>(null)
  const dragBusy = useRef(false)
  const pumpDrag = useCallback(function pump() {
    const ask = dragAsk.current
    if (dragBusy.current || !ask) return
    dragAsk.current = null
    dragBusy.current = true
    routeTrails(ask.points)
      .then((route) => setDragRoute({ route, index: ask.index }))
      .catch(() => {}) // no way there: the last line it had stays
      .finally(() => {
        dragBusy.current = false
        pump()
      })
  }, [])
  const dragWaypoints = (points: LonLat[] | null, index: number) => {
    if (!points) {
      dragAsk.current = null
      return setDragging(false)
    }
    if (!dragging) setDragRoute(null) // not the last drag's line
    setDragging(true)
    dragAsk.current = { points, index }
    pumpDrag()
  }
  const draftPreview = useMemo(() => {
    if (!drawing || (!dragging && !routing)) return null
    if (!dragRoute) return { line: null, snap: null } // the line faded while it's routed
    const { route, index } = dragRoute
    return { line: route.geometry, snap: dragging ? (route.waypoints[index] ?? null) : null }
  }, [drawing, dragging, routing, dragRoute])

  // The point that can't be reached, for the map to say so by it; not while it's dragged or routed again
  const unreachable = useMemo(
    () => (drawing && !dragging && !routing && unrouted?.point !== undefined ? { at: unrouted.waypoints[unrouted.point], text: unrouted.text } : null),
    [drawing, dragging, routing, unrouted],
  )

  const draftKey = (d: Draft) => JSON.stringify([d.name?.trim() ?? null, d.waypoints])
  // A stored hike as a draft: an automatic name stays automatic (and stays what it was until the ends move)
  const hikeDraft = (hike: MyHike): Draft => {
    if (hike.auto_name) setAutoName({ key: endsKey(hike.geometry.coordinates), name: hike.name })
    return { id: hike.id, name: hike.auto_name ? null : hike.name, waypoints: hike.waypoints }
  }
  const dirty = !!draft && draftKey(draft) !== savedKey
  // Leaving the draft: ask first when that would lose work
  const leaveDraft = () => {
    if (draft && dirty && draft.waypoints.length && !window.confirm('Discard the unsaved hike?')) return false
    setDraft(null)
    setDraftRoute(null)
    setPlanError(null)
    return true
  }
  const openDraft = (next: Draft, route: TrailRoute | null, edit: boolean) => {
    setEditing(edit)
    snappedKey.current = JSON.stringify(next.waypoints)
    setSavedKey(draftKey(next))
    setDraft(next)
    setDraftRoute(route)
    setHistory(NO_HISTORY)
    setPlanError(null)
  }
  // Done with editing a saved hike: saved if it changed; Cancel: back to it as saved
  const finishEditing = () => (dirty ? saveDraft() : setEditing(false))
  const cancelEditing = () => {
    if (draft?.id == null) return
    fetchMyHike(draft.id)
      .then((hike) => openDraft(hikeDraft(hike), hike, false))
      .catch((e: Error) => setPlanError(e.message))
  }
  const editWaypoints = (change: (points: Draft['waypoints']) => Draft['waypoints']) => {
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur() // working on the map: the phone's keyboard goes
    setPlanError(null)
    if (!draft) return
    const next = change(draft.waypoints)
    if (JSON.stringify(next) === JSON.stringify(draft.waypoints)) return // nothing to undo
    setHistory((h) => record(h, draft.waypoints))
    setDraft((d) => d && { ...d, waypoints: next })
  }
  // Undo and Redo: back to the points before the last change, whatever it was, or forward again
  const stepHistory = (step: typeof undo) => {
    if (!draft) return
    const done = step(history, draft.waypoints)
    if (!done) return
    setPlanError(null)
    setHistory(done.history)
    setDraft((d) => d && { ...d, waypoints: done.points })
  }

  const saveDraft = () => {
    if (!draft) return
    setSaving(true)
    saveMyHike(draft.id, draftName, draft.waypoints, draft.name === null)
      .then((hike) => {
        openDraft(hikeDraft(hike), hike, false) // saved: back to looking at it
        onSaved()
      })
      .catch((e: Error) => setPlanError(e.message))
      .finally(() => setSaving(false))
  }
  const deleteDraft = () => {
    if (!draft || draft.id === null || !window.confirm(`Delete “${draftName}”?`)) return
    setSaving(true)
    deleteMyHike(draft.id)
      .then(() => {
        onDeleted()
        setDraft(null)
        setDraftRoute(null)
      })
      .catch((e: Error) => setPlanError(e.message))
      .finally(() => setSaving(false))
  }
  // The draft's automatic name, again whenever its ends move: used until a name is typed (and again once it's left empty)
  const ends = draft && draftRoute && draft.waypoints.length >= 2 ? endsKey(draftRoute.geometry.coordinates) : null
  useEffect(() => {
    if (!ends || !map.current || autoName?.key === ends) return
    const [start, end] = JSON.parse(ends) as [LonLat, LonLat]
    const controller = new AbortController()
    hikeName(map.current, start, end, controller.signal).then((name) => !controller.signal.aborted && setAutoName({ key: ends, name }))
    return () => controller.abort()
  }, [ends, autoName, map])
  const draftName = (draft?.name ?? (ends && autoName?.key === ends ? autoName.name : null) ?? '').trim()

  return {
    draft, setDraft, editing, setEditing, drawing, draftRoute, setDraftRoute, draftName, draftPreview, dirty,
    history, stepHistory, editWaypoints, dragWaypoints, routing, unrouted: unrouted !== null, unreachable, planError, setPlanError, saving,
    hikeDraft, openDraft, leaveDraft, finishEditing, cancelEditing, saveDraft, deleteDraft,
  }
}
