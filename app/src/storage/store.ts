// The visitor's own data, kept in this browser only: settings in localStorage, planned hikes and the
// photo and forecast caches in IndexedDB. Nothing here is sent anywhere.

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

const DB_NAME = 'walter'
const VERSION = 2
export const PLANNED = 'planned'
export const PHOTOS = 'photos'
export const CACHE = 'cache' // downloaded data kept for a while, e.g. the weather forecast

let db: Promise<IDBDatabase> | null = null

function open(): Promise<IDBDatabase> {
  db ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, VERSION)
    request.onupgradeneeded = () => {
      const d = request.result
      if (!d.objectStoreNames.contains(PLANNED)) d.createObjectStore(PLANNED, { keyPath: 'id', autoIncrement: true })
      if (!d.objectStoreNames.contains(PHOTOS)) d.createObjectStore(PHOTOS)
      if (!d.objectStoreNames.contains(CACHE)) d.createObjectStore(CACHE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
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
/** Stores `value`; returns its key (a new id for planned hikes without one). */
export const put = (store: string, value: unknown, key?: IDBValidKey) =>
  run<IDBValidKey>(store, 'readwrite', (s) => (key === undefined ? s.put(value) : s.put(value, key)))
export const remove = (store: string, key: IDBValidKey) => run<undefined>(store, 'readwrite', (s) => s.delete(key))
export const clear = (store: string) => run<undefined>(store, 'readwrite', (s) => s.clear())

/** The station trips start and end at (chosen in the settings), or null */
export type Origin = Station
export const fetchOrigin = async (): Promise<Origin | null> => loadOrigin()

