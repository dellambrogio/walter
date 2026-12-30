// The visitor's own data, kept in this browser only: settings in localStorage (the stages starred or done too: stageMarks.ts),
// My Hikes and the photo and forecast caches in IndexedDB. Nothing here is sent anywhere.

import type { Station } from '../data_providers/sbb/types'

const ORIGIN_KEY = 'walter.origin'

export function loadOrigin(): Station | null {
  try {
    const value = JSON.parse(localStorage.getItem(ORIGIN_KEY) ?? 'null')
    return value && typeof value.name === 'string' && typeof value.lon === 'number' ? value : null
  } catch {
    return null
  }
}

export function saveOrigin(station: Station | null): void {
  if (station) localStorage.setItem(ORIGIN_KEY, JSON.stringify(station))
  else localStorage.removeItem(ORIGIN_KEY)
}

const LUNCH_KEY = 'walter.lunch'
export const LUNCH_OPTIONS = [0, 15, 30, 45, 60, 75, 90] // minutes
const DEFAULT_LUNCH = 45
const LUNCH_EVENT = 'walter-lunch'

/** The lunch break a day's plan starts with, in minutes (chosen in the settings) */
export function loadLunch(): number {
  const value = Number(localStorage.getItem(LUNCH_KEY))
  return localStorage.getItem(LUNCH_KEY) !== null && LUNCH_OPTIONS.includes(value) ? value : DEFAULT_LUNCH
}

export function saveLunch(minutes: number | null): void {
  if (minutes === null) localStorage.removeItem(LUNCH_KEY)
  else localStorage.setItem(LUNCH_KEY, String(minutes))
  window.dispatchEvent(new Event(LUNCH_EVENT))
}

/** Calls `listener` whenever the default lunch break changes (for useSyncExternalStore) */
export function onLunchChange(listener: () => void): () => void {
  window.addEventListener(LUNCH_EVENT, listener)
  return () => window.removeEventListener(LUNCH_EVENT, listener)
}

const NO_TRANSIT_KEY = 'walter.no-transit'
const NO_TRANSIT_EVENT = 'walter-no-transit'

/** Whether the days are planned without public transport (chosen in the settings): the hikes alone; with it at first */
export const loadNoTransit = (): boolean => localStorage.getItem(NO_TRANSIT_KEY) === 'true'

export function saveNoTransit(on: boolean): void {
  if (on) localStorage.setItem(NO_TRANSIT_KEY, 'true')
  else localStorage.removeItem(NO_TRANSIT_KEY)
  window.dispatchEvent(new Event(NO_TRANSIT_EVENT))
}

/** Calls `listener` whenever that changes (for useSyncExternalStore) */
export function onNoTransitChange(listener: () => void): () => void {
  window.addEventListener(NO_TRANSIT_EVENT, listener)
  return () => window.removeEventListener(NO_TRANSIT_EVENT, listener)
}

const CALENDAR_KEY = 'walter.calendar'
const CALENDAR_EVENT = 'walter-calendar'
export const CALENDARS = ['google', 'apple', 'microsoft'] as const
export type CalendarApp = (typeof CALENDARS)[number]
const DEFAULT_CALENDAR: CalendarApp = 'google'

/** The calendar "Add to calendar" puts the day in (chosen in the settings), Google's until another is chosen */
export function loadCalendar(): CalendarApp {
  const value = localStorage.getItem(CALENDAR_KEY)
  return CALENDARS.find((c) => c === value) ?? DEFAULT_CALENDAR
}

/** Saves the calendar; null puts back the default */
export function saveCalendar(calendar: CalendarApp | null): void {
  if (calendar === null) localStorage.removeItem(CALENDAR_KEY)
  else localStorage.setItem(CALENDAR_KEY, calendar)
  window.dispatchEvent(new Event(CALENDAR_EVENT))
}

/** Calls `listener` whenever the calendar changes (for useSyncExternalStore) */
export function onCalendarChange(listener: () => void): () => void {
  window.addEventListener(CALENDAR_EVENT, listener)
  return () => window.removeEventListener(CALENDAR_EVENT, listener)
}

const THEME_KEY = 'walter.theme' // read by index.html too, before the app starts
const THEME_EVENT = 'walter-theme'
export const THEMES = ['system', 'dark', 'light'] as const
export type Theme = (typeof THEMES)[number]

/** The interface's look (chosen in the settings), the system's until another is chosen */
export function loadTheme(): Theme {
  const value = localStorage.getItem(THEME_KEY)
  return THEMES.find((t) => t === value) ?? 'system'
}

export function saveTheme(theme: Theme): void {
  if (theme === 'system') localStorage.removeItem(THEME_KEY)
  else localStorage.setItem(THEME_KEY, theme)
  window.dispatchEvent(new Event(THEME_EVENT))
}

/** Calls `listener` whenever the interface theme changes */
export function onThemeChange(listener: () => void): () => void {
  window.addEventListener(THEME_EVENT, listener)
  return () => window.removeEventListener(THEME_EVENT, listener)
}

const ANIMATION_KEY = 'walter.animation'
const ANIMATION_EVENT = 'walter-animation'

/** Animate map: whether anything moves on the map (the dock's Layers, the Layers drawer's Animation), off by default */
export function loadAnimation(): boolean {
  return localStorage.getItem(ANIMATION_KEY) === 'true'
}

/** Saves the animation setting; null puts back the default (off) */
export function saveAnimation(on: boolean | null): void {
  if (on === null) localStorage.removeItem(ANIMATION_KEY)
  else localStorage.setItem(ANIMATION_KEY, String(on))
  window.dispatchEvent(new Event(ANIMATION_EVENT))
}

const ANIMATION_OFF_KEY = 'walter.animation-off'
/** What Animate map moves, each with a switch of its own in Layers → Animation, in its order there */
export const ANIMATED = ['dogs', 'wildlife', 'birds', 'transport', 'hikers', 'precipitation'] as const
export type Animated = (typeof ANIMATED)[number]

const animatedOff = () => (localStorage.getItem(ANIMATION_OFF_KEY) ?? '').split(',')

/** The kind's own switch, on by default, whatever Animate map says: it moves only with both on (`animates`) */
export const loadAnimated = (kind: Animated): boolean => !animatedOff().includes(kind)

/** Whether `kind` moves on the map: Animate map on, and its own switch too */
export const animates = (kind: Animated): boolean => loadAnimation() && loadAnimated(kind)

/** Saves a kind's switch: only those switched off are kept */
export function saveAnimated(kind: Animated, on: boolean): void {
  const off = ANIMATED.filter((k) => (k === kind ? !on : !loadAnimated(k)))
  if (off.length) localStorage.setItem(ANIMATION_OFF_KEY, off.join(','))
  else localStorage.removeItem(ANIMATION_OFF_KEY)
  window.dispatchEvent(new Event(ANIMATION_EVENT))
}

/** Calls `listener` whenever the animation setting, or a kind's switch, changes */
export function onAnimationChange(listener: () => void): () => void {
  window.addEventListener(ANIMATION_EVENT, listener)
  return () => window.removeEventListener(ANIMATION_EVENT, listener)
}

const WEEKDAY_KEY = 'walter.weekday'

/** The usual hiking weekday (0 Sunday … 6 Saturday), chosen in the settings; null for none (the hiking day starts as tomorrow) */
export function loadWeekday(): number | null {
  const value = localStorage.getItem(WEEKDAY_KEY)
  const day = Number(value)
  return value !== null && Number.isInteger(day) && day >= 0 && day <= 6 ? day : null
}

export function saveWeekday(day: number | null): void {
  if (day === null) localStorage.removeItem(WEEKDAY_KEY)
  else localStorage.setItem(WEEKDAY_KEY, String(day))
}

const DB_NAME = 'walter'
const VERSION = 3
export const MY_HIKES_STORE = 'my-hikes'
export const PHOTOS = 'photos'
export const CACHE = 'cache' // downloaded data kept for a while, e.g. the weather forecast

let db: Promise<IDBDatabase> | null = null
const OPEN_TIMEOUT_MS = 5000

function open(): Promise<IDBDatabase> {
  db ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, VERSION)
    let gaveUp = false
    request.onupgradeneeded = () => {
      const d = request.result
      // Stores of earlier versions that aren't used any more go
      for (const name of [...d.objectStoreNames]) if (![MY_HIKES_STORE, PHOTOS, CACHE].includes(name)) d.deleteObjectStore(name)
      if (!d.objectStoreNames.contains(MY_HIKES_STORE)) d.createObjectStore(MY_HIKES_STORE, { keyPath: 'id', autoIncrement: true })
      if (!d.objectStoreNames.contains(PHOTOS)) d.createObjectStore(PHOTOS)
      if (!d.objectStoreNames.contains(CACHE)) d.createObjectStore(CACHE)
    }
    request.onsuccess = () => {
      if (gaveUp) return request.result.close() // blocked, and given up on, before it opened
      // Another tab opening a newer version waits until this one lets go: let go, and open again when next needed
      request.result.onversionchange = () => {
        request.result.close()
        db = null
      }
      resolve(request.result)
    }
    request.onerror = () => {
      db = null
      reject(request.error)
    }
    // A Walter tab from before this version still holds the database, or waits for it too: say so rather than
    // wait (opening takes milliseconds otherwise)
    const giveUp = () => {
      if (gaveUp) return
      gaveUp = true
      db = null
      reject(new Error('Walter is open in another tab with an older version: reload or close that tab, then try again'))
    }
    request.onblocked = giveUp
    const timer = setTimeout(giveUp, OPEN_TIMEOUT_MS)
    request.addEventListener('success', () => clearTimeout(timer))
    request.addEventListener('error', () => clearTimeout(timer))
  })
  return db
}

function run<T>(store: string, mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const tx = d.transaction(store, mode)
        const request = action(tx.objectStore(store))
        tx.oncomplete = () => resolve(request.result)
        tx.onerror = () => reject(tx.error)
        tx.onabort = () => reject(tx.error)
      }),
  )
}

export const getAll = <T>(store: string) => run<T[]>(store, 'readonly', (s) => s.getAll() as IDBRequest<T[]>)
export const getOne = <T>(store: string, key: IDBValidKey) => run<T | undefined>(store, 'readonly', (s) => s.get(key))
/** Stores `value`; returns its key (a new id for My Hikes without one). */
export const put = (store: string, value: unknown, key?: IDBValidKey) =>
  run<IDBValidKey>(store, 'readwrite', (s) => (key === undefined ? s.put(value) : s.put(value, key)))
export const remove = (store: string, key: IDBValidKey) => run<undefined>(store, 'readwrite', (s) => s.delete(key))
export const clear = (store: string) => run<undefined>(store, 'readwrite', (s) => s.clear())

/** The station trips start and end at (chosen in the settings), or null */
export type Origin = Station
export const fetchOrigin = async (): Promise<Origin | null> => loadOrigin()


