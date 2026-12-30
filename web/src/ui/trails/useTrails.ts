// The ski trails and sledge runs in an activity that lists them: their rows, the filters, the one open in its panel (from
// the link's trail=, the list or a click on the map) and what the map shows of them.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchTrail, fetchTrailRows, type TrailDetail, type TrailKind, type TrailRow } from '../../data_providers/openstreetmap/api'
import type { BBox } from '../../data_providers/swisstopo/api'
import { trailWind, type TrailWind, type WindGrid } from '../../data_providers/meteoswiss/api'
import type { MapTrails } from '../map/MapView'
import { matchesTrail, readTrailParams, stationKm, type TrailFilters } from '../search/trailFilters'
import type { ListedTrail } from './trailText'

type Options = {
  link: URLSearchParams // the page's link as it was opened
  on: boolean // the activity lists trails
  kinds: TrailKind[] // the kinds on the map (their layers on)
  text: string // the search
  origin: { lon: number; lat: number } | null // the start station
  view: BBox | null // the map's area, for "Map area only"
  inViewOnly: boolean
  onFocus: (bbox: BBox) => void // fly to a trail opened from the list or the link
  wind: Map<number, WindGrid> | null // the hiking day's wind, by hour; null: no forecast for it (or not loaded)
}

const overlaps = (a: BBox, b: BBox) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1]

export function useTrails({ link, on, kinds, text, origin, view, inViewOnly, onFocus, wind }: Options) {
  const [rows, setRows] = useState<TrailRow[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [filters, setFilters] = useState<TrailFilters>(() => readTrailParams(link))
  const [selected, setSelected] = useState<{ id: string; fly: boolean } | null>(() => {
    const id = link.get('trail')
    return id ? { id, fly: !link.get('map') } : null
  })
  const [detail, setDetail] = useState<TrailDetail | null>(null)
  const [error, setError] = useState<{ id: string; message: string } | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)

  const wanted = on || !!selected
  useEffect(() => {
    if (!wanted || rows) return
    const controller = new AbortController()
    fetchTrailRows(controller.signal)
      .then(setRows)
      .catch((e: Error) => e.name !== 'AbortError' && setLoadError(true))
    return () => controller.abort()
  }, [wanted, rows])

  useEffect(() => {
    if (!selected) return
    const controller = new AbortController()
    fetchTrail(selected.id, controller.signal)
      .then((found) => {
        setDetail(found)
        if (selected.fly) onFocus(found.bbox)
      })
      .catch((e: Error) => e.name !== 'AbortError' && setError({ id: selected.id, message: e.message }))
    return () => controller.abort()
  }, [selected, onFocus])

  const byId = useMemo(() => (rows ? new Map(rows.map((r) => [r.id, r])) : null), [rows])
  // Each ski trail's wind over the day, from its sample points
  const winds = useMemo(() => {
    if (!rows || !wind) return null
    const out = new Map<string, TrailWind>()
    for (const r of rows) {
      const w = r.samples?.length ? trailWind(wind, r.samples) : null
      if (w) out.set(r.id, w)
    }
    return out
  }, [rows, wind])
  const kindsKey = kinds.join(',')
  const results = useMemo((): ListedTrail[] | null => {
    if (!rows || !on) return null
    const shown = kindsKey.split(',') as TrailKind[]
    // a kind picked that isn't on the map (a link's, from an activity with both) doesn't empty the list: the kinds shown
    const picked = filters.kinds.filter((k) => shown.includes(k))
    const f = picked.length ? filters : { ...filters, kinds: shown }
    return rows
      .filter((r) => shown.includes(r.kind))
      .map((r) => ({ ...r, station_km: stationKm(origin, r.point), wind: winds?.get(r.id) ?? null }))
      .filter((r) => matchesTrail(f, text, r, r.station_km, winds ? (r.wind?.gust ?? null) : undefined))
  }, [rows, on, kindsKey, origin, filters, text, winds])
  const listed = useMemo(() => (results && inViewOnly && view ? results.filter((r) => overlaps(r.bbox, view)) : results), [results, inViewOnly, view])

  const open = useCallback((id: string, fly: boolean) => setSelected({ id, fly }), [])
  const close = useCallback(() => setSelected(null), [])
  const current = detail && detail.id === selected?.id ? detail : null

  // The trails of the kinds shown (an activity with ski trails only leaves the sledge runs out): the list's "of" count
  const shownTotal = useMemo(() => rows?.filter((r) => kindsKey.split(',').includes(r.kind)).length ?? 0, [rows, kindsKey])
  // The map: the filters' trails at full strength (a trail hovered in the list alone), the open one outlined
  const filtering = !!results && results.length !== shownTotal
  const kept = useMemo(() => (hovered ? [hovered] : filtering && results ? results.map((r) => r.id) : null), [hovered, filtering, results])
  const map: MapTrails = useMemo(
    () => ({ rows: byId, kept: on ? kept : null, alone: on && !!hovered, outline: on ? current : null, onTrail: (id: string) => open(id, matchMedia('(max-width: 720px), (max-height: 500px)').matches) }),
    [byId, on, kept, hovered, current, open],
  )

  return {
    rows,
    winds, // each ski trail's wind over the hiking day; null: no forecast for it
    total: shownTotal,
    loadError,
    filters,
    setFilters,
    results,
    listed,
    selectedId: selected?.id ?? null,
    trail: current,
    loading: !!selected && !current,
    error: error && error.id === selected?.id ? error.message : null,
    open,
    close,
    setHovered,
    map,
  }
}
