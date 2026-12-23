// What Walter keeps in this browser, to show it in ☰ Walter → Data (User data → Stored data): its localStorage keys
// (those starting walter.: other apps on the same address, e.g. localhost, keep theirs there too) with their
// values, and each IndexedDB store with how many entries and how much it holds.

import { CACHE, getAll, MY_HIKES_STORE, PHOTOS } from './store'

export type StoredEntry = { key: string; value: string; bytes: number }
export type StoredStore = { name: string; entries: number; bytes: number }

const PREFIX = 'walter.'

/** Walter's localStorage keys, sorted, with its value (JSON indented) and its size. */
export function webStorageEntries(storage: Storage = localStorage): StoredEntry[] {
  const out: StoredEntry[] = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key === null || !key.startsWith(PREFIX)) continue
    const raw = storage.getItem(key) ?? ''
    out.push({ key, value: pretty(raw), bytes: new Blob([key, raw]).size })
  }
  return out.sort((a, b) => a.key.localeCompare(b.key))
}

function pretty(raw: string): string {
  try {
    const value: unknown = JSON.parse(raw)
    return typeof value === 'object' && value !== null ? JSON.stringify(value, null, 2) : raw
  } catch {
    return raw
  }
}

/** The IndexedDB stores: My Hikes, the photos and the downloaded data cache. */
export async function indexedDbStores(): Promise<StoredStore[]> {
  return Promise.all(
    [MY_HIKES_STORE, PHOTOS, CACHE].map(async (name) => {
      const all = await getAll<unknown>(name)
      return { name, entries: all.length, bytes: all.reduce<number>((sum, v) => sum + sizeOf(v), 0) }
    }),
  )
}

export function sizeOf(value: unknown): number {
  if (value instanceof Blob) return value.size
  if (value instanceof ArrayBuffer) return value.byteLength
  if (value && typeof value === 'object') {
    // A Blob inside an object (a photo with its details) counts by its size, not as "{}"
    let blobs = 0
    const json = JSON.stringify(value, (_k, v: unknown) => {
      if (v instanceof Blob) {
        blobs += v.size
        return null
      }
      return v
    })
    return blobs + new Blob([json ?? '']).size
  }
  return new Blob([JSON.stringify(value) ?? '']).size
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
