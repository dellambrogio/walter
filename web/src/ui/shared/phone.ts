// What a phone needs beyond the layout: the on-screen keyboard's height, and the screen kept on

import { useEffect } from 'react'

/** A phone, upright or on its side */
export const isPhone = (): boolean => typeof matchMedia === 'function' && matchMedia('(max-width: 720px), (pointer: coarse) and (max-height: 500px)').matches

/** The on-screen keyboard's height as --kb on the root (0 without), and .keyboard while it's up: it covers the
 *  bottom of the page without resizing it (iOS, Chrome on Android), so what sits there (the results sheet) rises
 *  above it. Only while a field has the focus: a pinch zoom shrinks the visual viewport too. */
export function useKeyboardInset() {
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const root = document.documentElement
    const set = () => {
      const typing = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement
      const kb = typing ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0
      root.style.setProperty('--kb', `${kb}px`)
      root.classList.toggle('keyboard', kb > 80)
    }
    const later = () => setTimeout(set, 50) // the focus moves before the keyboard goes
    set()
    vv.addEventListener('resize', set)
    vv.addEventListener('scroll', set)
    window.addEventListener('focusin', set)
    window.addEventListener('focusout', later)
    return () => {
      vv.removeEventListener('resize', set)
      vv.removeEventListener('scroll', set)
      window.removeEventListener('focusin', set)
      window.removeEventListener('focusout', later)
      root.style.removeProperty('--kb')
      root.classList.remove('keyboard')
    }
  }, [])
}

/** Keep the screen on while `on` (a hike open on a phone, to follow it on the trail). The browser lets go of the
 *  lock when the page is hidden: it's taken again when it's shown. Without the Wake Lock API, nothing. */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let live = true
    const take = () => {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) return
      navigator.wakeLock.request('screen').then(
        (l) => (live ? (lock = l) : void l.release()),
        () => {}, // refused (battery saver, no user gesture yet): the screen goes off as usual
      )
    }
    take()
    document.addEventListener('visibilitychange', take)
    return () => {
      live = false
      document.removeEventListener('visibilitychange', take)
      void lock?.release()
    }
  }, [on])
}
