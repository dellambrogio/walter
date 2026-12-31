// Panorama: pick a point on the map and a panel opens onto the view from there, drawn by a second map of
// its own (PanoramaPanel), at eye level. While it's open the main map stays as it is: a click on it, or dragging the marker, moves the point,
// and a marker there shows which way the panorama faces. Off with ×, Cancel or Escape.

import * as maplibregl from 'maplibre-gl'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { LngLat } from '../lookat/geo'
import { ACROSS } from './view'

export type Panorama = {
  active: boolean
  /** Waiting for the first click: where to stand */
  picking: boolean
  at: LngLat | null
  /** The way the panorama faces when it opens: the main map's bearing then */
  startBearing: number
  start: () => void
  stop: () => void
  /** The panorama's view turned: the marker follows */
  face: (bearing: number, across: number) => void
}

/** The person standing where the panorama is from */
export const PERSON = '<span class="lookat-marker from"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6" r="2.6" fill="#fff"/><path d="M12 10v6m0 0-3 5m3-5 3 5M8 12.5l4-2 4 2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'

// A wedge pointing up (north, before the marker turns) from the middle of a 120 px square, `across` degrees wide
export const wedge = (across: number) => {
  const r = 56
  const a = ((Math.min(170, across) / 2) * Math.PI) / 180
  const x = r * Math.sin(a)
  const y = r * Math.cos(a)
  return `M60 60 L${60 - x} ${60 - y} A${r} ${r} 0 0 1 ${60 + x} ${60 - y} Z`
}

/** The wedge alone, on a viewpoint whose panel shows the view (null: none): returns what turns it */
export function useWedge(map: maplibregl.Map | null, at: LngLat | null): Panorama['face'] {
  const marker = useRef<{ m: maplibregl.Marker; path: SVGPathElement } | null>(null)
  const facing = useRef({ bearing: 0, across: ACROSS.start })
  const face = useCallback((bearing: number, across: number) => {
    facing.current = { bearing, across }
    marker.current?.m.setRotation(bearing)
    marker.current?.path.setAttribute('d', wedge(across))
  }, [])
  useEffect(() => {
    if (!map || !at) return
    const el = document.createElement('div')
    el.className = 'panorama-marker'
    el.innerHTML = '<svg class="panorama-wedge" viewBox="0 0 120 120" aria-hidden="true"><path/></svg>'
    const m = new maplibregl.Marker({ element: el, rotationAlignment: 'map', pitchAlignment: 'map' }).setLngLat(at).addTo(map)
    marker.current = { m, path: el.querySelector('path')! }
    face(facing.current.bearing, facing.current.across)
    return () => {
      m.remove()
      marker.current = null
    }
  }, [map, at, face])
  return face
}

export function usePanorama(map: maplibregl.Map | null): Panorama {
  const [active, setActive] = useState(false)
  const [at, setAt] = useState<LngLat | null>(null)
  const [startBearing, setStartBearing] = useState(0)
  const [facing, setFacing] = useState({ bearing: 0, across: ACROSS.start })

  const stop = useCallback(() => {
    setActive(false)
    setAt(null)
  }, [])
  const start = useCallback(
    () => {
      const b = map?.getBearing() ?? 0
      setStartBearing(b)
      setFacing({ bearing: b, across: ACROSS.start })
      setAt(null)
      setActive(true)
    },
    [map],
  )
  const face = useCallback((bearing: number, across: number) => setFacing({ bearing, across }), [])

  // A click on the map: where to stand, the first time and every time after
  useEffect(() => {
    if (!map || !active) return
    const container = map.getContainer()
    container.classList.add('lookat-picking')
    const onClick = (e: maplibregl.MapMouseEvent) => setAt([e.lngLat.lng, e.lngLat.lat])
    map.on('click', onClick)
    return () => {
      map.off('click', onClick)
      container.classList.remove('lookat-picking')
    }
  }, [map, active])

  // The marker: a person in a wedge, the wedge turned the way the panorama faces and as wide as it sees
  const marker = useRef<{ m: maplibregl.Marker; path: SVGPathElement } | null>(null)
  const facingNow = useRef(facing)
  const cancelDrag = useRef<(() => boolean) | null>(null) // puts a marker being dragged back; false: none is
  const turn = () => {
    const { bearing, across } = facingNow.current
    marker.current?.m.setRotation(bearing)
    marker.current?.path.setAttribute('d', wedge(across))
  }
  useEffect(() => {
    if (!map || !at) return
    const el = document.createElement('div')
    el.className = 'panorama-marker'
    el.innerHTML =
      '<svg class="panorama-wedge" viewBox="0 0 120 120" aria-hidden="true"><path/></svg>' +
      PERSON
    const m = new maplibregl.Marker({ element: el, rotationAlignment: 'map', pitchAlignment: 'map' }).setLngLat(at).addTo(map)
    marker.current = { m, path: el.querySelector('path')! }
    // The person can be dragged elsewhere (our own drag, from pointer events: the same for a
    // mouse and a finger, and the map doesn't pan under it); the panorama moves there when it's dropped
    const person = el.querySelector<HTMLElement>('.lookat-marker')!
    person.title = 'Where the panorama looks from: drag to move'
    let dragging = false
    for (const type of ['mousedown', 'touchstart', 'click'] as const) person.addEventListener(type, (e) => e.stopPropagation()) // not the map's
    person.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      e.stopPropagation()
      person.setPointerCapture(e.pointerId)
      dragging = true
      el.classList.add('dragging')
    })
    person.addEventListener('pointermove', (e) => {
      if (!dragging) return
      const box = map.getCanvasContainer().getBoundingClientRect()
      m.setLngLat(map.unproject([e.clientX - box.left, e.clientY - box.top]))
    })
    const end = (cancelled: boolean) => {
      if (!dragging) return
      dragging = false
      el.classList.remove('dragging')
      if (cancelled) return void m.setLngLat(at)
      const { lng, lat } = m.getLngLat()
      if (lng !== at[0] || lat !== at[1]) setAt([lng, lat])
    }
    person.addEventListener('pointerup', () => end(false))
    person.addEventListener('pointercancel', () => end(true))
    cancelDrag.current = () => {
      if (!dragging) return false
      end(true)
      return true
    }
    turn()
    return () => {
      m.remove()
      marker.current = null
      cancelDrag.current = null
    }
  }, [map, at])
  useEffect(() => {
    facingNow.current = facing
    turn()
  }, [facing])

  // Escape cancels a drag of the marker, else closes the panorama (not while typing somewhere), and nothing more: heard
  // on the document, after what's on top (popovers, dialogs: the window's capture phase) and before the panel behind it
  // (the window)
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (e.target as HTMLElement | null)?.closest?.('input, textarea, select')) return
      e.stopImmediatePropagation() // nor Conditions, heard there too
      if (!cancelDrag.current?.()) stop()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [active, stop])

  return { active, picking: active && !at, at, startBearing, start, stop, face }
}
