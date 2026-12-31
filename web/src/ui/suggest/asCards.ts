// Whether a page's list is shown as cards or as rows: each page keeps its own, in this browser

import { useSyncExternalStore } from 'react'

export type ListPage = 'hikes' | 'plan'
const KEYS: Record<ListPage, string> = { hikes: 'walter.mobile.cards', plan: 'walter.mobile.planCards' }

const read = (page: ListPage) => {
  try { return (localStorage.getItem(KEYS[page]) ?? (page === 'plan' ? '1' : '0')) === '1' } catch { return page === 'plan' }
}
const now: Record<ListPage, boolean> = { hikes: read('hikes'), plan: read('plan') }
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const useAsCards = (page: ListPage) => useSyncExternalStore(subscribe, () => now[page])

export function showAsCards(page: ListPage, on: boolean) {
  now[page] = on
  try { localStorage.setItem(KEYS[page], on ? '1' : '0') } catch { /* not kept */ }
  listeners.forEach((l) => l())
}
