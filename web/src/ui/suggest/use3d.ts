// The cards' pictures in 3D (view3d.ts), made one after the other and only for the cards on the screen; those scrolled past are left out.
// Only on a device that can (able3d.ts): elsewhere, and where 3D doesn't work, the flat maps stay

import { useEffect, useState, type RefObject } from 'react'
import type { StageWay } from '../../data_providers/ways'
import { rideOf } from '../rides/rideText'
import { useWide } from '../shared/useWide'
import { able3d, took } from './able3d'
import type { Outing } from './outing'

/** ms a card is on the screen before its picture is asked for: not while scrolling past */
const REST_MS = 350
/** So many pictures are kept for this visit, the latest looked at */
const KEPT = 150

type Wish = { hike: Outing; way: StageWay | undefined; wide: boolean; controller: AbortController; end: () => void }
const made = new Map<string, string>()
const wishes: Wish[] = []
let busy = false
let broken = false // no WebGL

const seen = () =>
  new Promise<void>((resolve) => {
    if (!document.hidden) return resolve()
    document.addEventListener('visibilitychange', () => resolve(), { once: true }) // a hidden page draws nothing
  })

function keep(id: string, url: string) {
  made.set(id, url)
  for (const [old, gone] of made) {
    if (made.size <= KEPT) break
    made.delete(old)
    URL.revokeObjectURL(gone)
  }
}

async function work() {
  if (busy) return
  busy = true
  for (let wish = wishes.shift(); wish; wish = wishes.shift()) {
    const { hike, way, wide, controller, end } = wish
    if (controller.signal.aborted) continue
    await seen()
    const from = performance.now()
    try {
      const { picture3d } = await import('./view3d')
      if (!broken && able3d(wide) && !made.has(hike.id)) {
        const url = await picture3d(hike, way, controller.signal)
        took(performance.now() - from)
        if (url) keep(hike.id, url)
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        console.warn(e)
        took(Infinity)
      }
      if (!document.createElement('canvas').getContext('webgl2')) broken = true
    }
    end()
  }
  busy = false
}

/** view: the card's picture, once there is one; waiting: it's being made, or next; on: it's wanted */
export function use3d(card: RefObject<HTMLElement | null>, hike: Outing, way: StageWay | undefined, on = true): { view?: string; waiting: boolean } {
  const wide = useWide()
  const [view, setView] = useState(() => made.get(hike.id))
  const [waiting, setWaiting] = useState(false)
  const known = !!way || (!!hike.sport && !rideOf(hike.id)) // which way it climbs, but for the ski trails without one
  useEffect(() => {
    if (!on || !known || view || !card.current) return
    let rest: ReturnType<typeof setTimeout> | undefined
    let controller: AbortController | null = null
    const leave = () => {
      clearTimeout(rest)
      controller?.abort()
      controller = null
    }
    const ask = () => {
      if (broken || !able3d(wide)) return
      const mine = (controller = new AbortController())
      setWaiting(true)
      wishes.push({ hike, way, wide, controller: mine, end: () => {
        if (mine.signal.aborted) return
        setWaiting(false)
        setView(made.get(hike.id))
      } })
      void work()
    }
    const watch = new IntersectionObserver(([e]) => {
      leave()
      setWaiting(false)
      if (e.isIntersecting) rest = setTimeout(ask, REST_MS)
    })
    watch.observe(card.current)
    return () => { watch.disconnect(); leave() }
  }, [on, wide, known, view, card, hike, way])
  return { view, waiting: waiting && !view }
}
