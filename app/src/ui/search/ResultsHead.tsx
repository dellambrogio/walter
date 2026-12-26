// The results' header, one line: what's listed and how many, and at its right end the sort, a quiet button that opens a
// menu with the orders and, for the hikes, Group by canton. Shared by the hikes' list (FilterPanel) and the trails'.

import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SortIcon } from './chips'

const DOCK = 80 // px at the window's bottom, the dock's: the menu stays above it

type Props<S extends string> = {
  title: string
  count: string
  countTitle?: string
  sorts: { id: S; label: string; short?: string }[] // short: on the button, where the label is long
  sort: S
  onSort: (sort: S) => void
  grouped?: boolean // undefined: no Group by canton (the trails, a bundle without cantons)
  onGrouped?: (grouped: boolean) => void
}

export function ResultsHead<S extends string>({ title, count, countTitle, sorts, sort, onSort, grouped, onGrouped }: Props<S>) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const current = sorts.find((s) => s.id === sort)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => ref.current?.contains(e.target as Node) || setOpen(false)
    // Capture phase, so Escape closes the menu and not what's behind it
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
      e.stopImmediatePropagation()
    }
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  // Under the button, or above it where there's more room (a phone's half sheet); placed again when the sheet changes
  // height, as when the keyboard goes
  useLayoutEffect(() => {
    const el = menu.current
    if (!open || !el || !button.current) return
    const place = () => {
      const at = button.current!.getBoundingClientRect()
      const below = window.innerHeight - DOCK - at.bottom
      const above = at.top - 12
      const up = below < el.scrollHeight && above > below
      el.classList.toggle('up', up)
      el.style.maxHeight = `${Math.max(up ? above : below, 120)}px`
    }
    place()
    el.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true })
    const sheet = el.closest('.sidebar-cards')
    const resized = new ResizeObserver(place)
    if (sheet) resized.observe(sheet)
    window.addEventListener('resize', place)
    return () => {
      resized.disconnect()
      window.removeEventListener('resize', place)
    }
  }, [open])

  const onMenuKey = (e: KeyboardEvent) => {
    if (e.key === 'Tab') return setOpen(false)
    const items = [...menu.current!.querySelectorAll<HTMLElement>('button')]
    const at = items.indexOf(document.activeElement as HTMLElement)
    const to = { ArrowDown: at + 1, ArrowUp: at < 0 ? -1 : at - 1, Home: 0, End: -1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    items.at(to % items.length)?.focus()
  }

  return (
    <div className="results-head">
      <h3>
        <span className="results-title" title={title}>{title}</span>
        <span className="results-count" title={countTitle}>{count}</span>
      </h3>
      <div className="results-sort" ref={ref}>
        <button ref={button} className="results-sort-button" aria-haspopup="menu" aria-expanded={open}
          aria-label={`Sort by: ${current?.label ?? ''}`} title={current && `Sorted by ${current.label}`} onClick={() => setOpen(!open)}>
          <SortIcon />
          <span>{current?.short ?? current?.label ?? 'Sort'}</span>
          <span className="filter-chip-caret" aria-hidden="true">▾</span>
        </button>
        {open && (
          <div className="results-menu" role="menu" aria-label="Sort by" ref={menu} onKeyDown={onMenuKey}>
            <p aria-hidden="true">Sort by</p>
            {sorts.map((s) => (
              <button key={s.id} role="menuitemradio" aria-checked={s.id === sort}
                onClick={() => {
                  onSort(s.id)
                  setOpen(false)
                  button.current?.focus()
                }}>
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {s.id === sort && <path d="M3 8.5l3.5 3.5L13 4.5" />}
                </svg>
                {s.label}
              </button>
            ))}
            {grouped !== undefined && (
              <button className="results-group" role="menuitemcheckbox" aria-checked={grouped} onClick={() => onGrouped?.(!grouped)}>
                Group by canton
                <span className="layer-switch" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
