// Where the device is, on the map: a blue dot in a paler circle as wide as the position is uncertain, following it
// until switched off. Asked for only when its button is pressed, never kept, never sent anywhere

import { LocateFixed } from 'lucide-react'
import * as maplibregl from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'

type State = 'off' | 'asking' | 'on'
const SAYS = {
  denied: 'Walter may not see where you are. Allow it in your browser’s settings.',
  unknown: 'Your position could not be found. Try again in the open.',
  abroad: 'You are outside Switzerland, which is all the map covers.',
}
const CLOSE_UP = 14 // the zoom it goes to, unless already closer

const inSwitzerland = ([lon, lat]: [number, number]) => lon > 5.9 && lon < 10.55 && lat > 45.75 && lat < 47.85

/** The dot and its circle, which keeps its size on the ground as the map zooms */
function locationMarker(map: maplibregl.Map) {
  const div = (className: string) => {
    const el = document.createElement('div')
    el.className = className
    return el
  }
  const circle = div('my-location-accuracy')
  circle.setAttribute('aria-hidden', 'true')
  const dot = div('my-location-dot')
  dot.title = 'You are here'
  const markers = [
    new maplibregl.Marker({ element: circle, rotationAlignment: 'map', pitchAlignment: 'map' }),
    new maplibregl.Marker({ element: dot }),
  ]
  let accuracy = 0 // m
  const resize = () => {
    const metresPerPixel = (40_075_017 * Math.cos((markers[0].getLngLat().lat * Math.PI) / 180)) / (512 * 2 ** map.getZoom())
    circle.style.width = circle.style.height = `${(2 * accuracy) / metresPerPixel}px`
  }
  let added = false
  return {
    move(at: [number, number], accuracy_m: number) {
      accuracy = accuracy_m
      markers.forEach((m) => m.setLngLat(at))
      resize()
      if (added) return
      added = true
      markers.forEach((m) => m.addTo(map))
      map.on('zoom', resize)
    },
    remove() {
      map.off('zoom', resize)
      markers.forEach((m) => m.remove())
    },
  }
}

/** The map button's state: a press shows where you are and goes there; the next one goes back there if it's out of view,
 *  else hides it. onHere: each time it goes there */
export function useMyLocation(map: maplibregl.Map | null, onHere: () => void) {
  const [state, setState] = useState<State>('off')
  const [problem, setProblem] = useState<keyof typeof SAYS | null>(null)
  const at = useRef<[number, number] | null>(null)
  const watching = state !== 'off'
  const hereRef = useRef(onHere)
  useEffect(() => {
    hereRef.current = onHere
  })

  useEffect(() => {
    if (!map || !watching) return
    const marker = locationMarker(map)
    const fail = (why: keyof typeof SAYS) => {
      setProblem(why)
      setState('off')
    }
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const here: [number, number] = [coords.longitude, coords.latitude]
        if (!inSwitzerland(here)) return fail('abroad')
        const first = !at.current
        at.current = here
        marker.move(here, coords.accuracy)
        if (!first) return // the map stays the visitor's to move
        setState('on')
        goTo(map, here)
        hereRef.current()
      },
      (e) => {
        if (e.code === e.PERMISSION_DENIED) fail('denied')
        else if (!at.current) fail('unknown') // lost for a while (a tunnel): the last one stays
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 10_000 },
    )
    return () => {
      navigator.geolocation.clearWatch(watch)
      marker.remove()
      at.current = null
    }
  }, [map, watching])

  useEffect(() => {
    if (!problem) return
    const timer = setTimeout(() => setProblem(null), 8000)
    return () => clearTimeout(timer)
  }, [problem])

  const press = () => {
    if (!map) return
    setProblem(null)
    if (at.current && !map.getBounds().contains(at.current)) {
      goTo(map, at.current)
      onHere()
    } else setState(watching ? 'off' : 'asking')
  }
  return { state, press, says: problem && SAYS[problem] }
}

const goTo = (map: maplibregl.Map, center: [number, number]) => void map.flyTo({ center, zoom: Math.max(map.getZoom(), CLOSE_UP), duration: 1200 })

export const MyLocationButton = ({ state, press }: Pick<ReturnType<typeof useMyLocation>, 'state' | 'press'>) => (
  <button type="button" className={`map-button-location ${state}`} aria-label="My location" aria-pressed={state !== 'off'} aria-busy={state === 'asking'} title={state === 'asking' ? 'Looking for where you are…' : 'My location'} onClick={press}>
    <LocateFixed size={17} aria-hidden="true" />
  </button>
)
