// Walter's notifications, all of them: one at a time, always in the same place (Notifications.tsx). Two kinds:
// - notify(): something that just happened (a link copied, what a layer shows). It goes by itself, after the time it takes to read it.
// - useNotice(): something that holds for now (what narrows the hikes, the season's offer). It stays until it no longer holds.
// The first kind goes over the second, which is back afterwards.

import { useEffect, useRef, useSyncExternalStore } from 'react'

export type Button = { label: string; run: () => void }
export type Notice = {
  title?: string // in bold before the text
  text: string
  action?: Button
  close?: Button & { word?: boolean } // ×, or its label in words
}
export type Shown = Notice & { key: string }

let passing: Shown | null = null
let held: (Shown & { id: string })[] = [] // in the order they came: the last one shows
let count = 0
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

const changed = () => listeners.forEach((l) => l())
export const shown = (): Shown | null => passing ?? held.at(-1) ?? null

/** How long a text stays: the time to read it, 3 to 9 s */
export const readMs = (text: string) => Math.min(9000, Math.max(3000, 1500 + text.length * 80))

function dismiss() {
  clearTimeout(timer)
  passing = null
  changed()
}

/** Says something that just happened; it takes the place of the one before */
export function notify(text: string, { title }: { title?: string } = {}): void {
  clearTimeout(timer)
  passing = { key: `passing-${++count}`, title, text, close: { label: 'Close', run: dismiss } }
  timer = setTimeout(dismiss, readMs(`${title ?? ''}${text}`))
  changed()
}

/** Shows it until released; again with the same id, it changes where it is */
export function hold(id: string, notice: Notice): void {
  const next = { ...notice, id, key: id }
  held = held.some((h) => h.id === id) ? held.map((h) => (h.id === id ? next : h)) : [...held, next]
  changed()
}

export function release(id: string): void {
  held = held.filter((h) => h.id !== id)
  changed()
}

/** Shows the notice as long as it's given and the component is there; null: none */
export function useNotice(id: string, notice: Notice | null): void {
  const latest = useRef(notice)
  useEffect(() => {
    latest.current = notice
  })
  const on = notice !== null
  const { title, text = '', action, close } = notice ?? {}
  const actionLabel = action?.label
  const closeLabel = close?.label
  const word = close?.word
  useEffect(() => (on ? () => release(id) : undefined), [id, on])
  useEffect(() => {
    if (!on) return
    hold(id, {
      title, text,
      action: actionLabel ? { label: actionLabel, run: () => latest.current?.action?.run() } : undefined,
      close: closeLabel ? { label: closeLabel, word, run: () => latest.current?.close?.run() } : undefined,
    })
  }, [id, on, title, text, actionLabel, closeLabel, word])
}

export const useShown = (): Shown | null => useSyncExternalStore((l) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}, shown)
