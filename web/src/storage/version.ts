// Walter's version (web/package.json, set at build by vite.config.ts) and the newest one this browser has run,
// kept so the data stored by an older version can be brought up to date by the migrations in migrations/ (its
// README says how to add one): each runs once in each browser that last ran an older version.

import { MIGRATIONS } from './migrations'

export const REPO = 'https://github.com/dellambrogio/walter'
export const WHATSAPP = 'https://whatsapp.com/channel/0029VbEoSqq0LKZ6ZiOw6g2x' // Walter's channel, for news
export const APP_VERSION: string = __APP_VERSION__
/** The commit the app was built from (short hash), '' when unknown */
export const BUILD_COMMIT: string = __BUILD_COMMIT__
/** When the app was built (ISO 8601) */
export const BUILD_DATE: string = __BUILD_DATE__
/** The data bundle's Release (data-YYYYMMDD-HHMM), '' for the local bundle */
export const DATA_RELEASE: string = __DATA_RELEASE__

/** When a data Release was published, from its tag (`just publish-data` names it by Swiss time); null for another name */
export function releaseDate(tag: string): string | null {
  const m = /^data-(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)$/.exec(tag)
  if (!m) return null
  const [y, mo, d, h, min] = m.slice(1).map(Number)
  return formatDate(new Date(Date.UTC(y, mo - 1, d, h, min)), 'UTC')
}

/** "23 Dec 2026", from YYYY-MM-DD */
export const formatDay = (day: string): string =>
  new Date(day).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' })

/** "23 December 2026 at 12:10", in Swiss time as the app's other times */
export function formatDate(date: Date, timeZone = 'Europe/Zurich', month: 'long' | 'short' = 'long'): string {
  return date.toLocaleString('en-GB', { timeZone, day: 'numeric', month, year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const VERSION_KEY = 'walter.version'
// Data from before the version was kept: any of these means Walter ran here at 0.0.0
const OLDER_KEYS = ['walter.origin', 'walter.lunch', 'walter.weekday', 'walter.mode', 'walter.modes', 'walter.dockSize']
const PRE_VERSION = '0.0.0'

/** -1, 0 or 1 as `a` is older than, the same as or newer than `b` ("1.10.0" is newer than "1.9.3") */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0)
    if (d) return Math.sign(d)
  }
  return 0
}

const isVersion = (v: unknown): v is string => typeof v === 'string' && /^\d+(\.\d+){0,2}$/.test(v)

/** The newest version that ran in this browser: '0.0.0' for one from before versions were kept, null for none */
export function loadLastVersion(): string | null {
  const stored = localStorage.getItem(VERSION_KEY)
  if (isVersion(stored)) return stored
  return OLDER_KEYS.some((k) => localStorage.getItem(k) !== null) || hasLayers() ? PRE_VERSION : null
}

function hasLayers(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i)?.startsWith('walter.layers')) return true
  } catch {
    // a stand-in localStorage without keys (tests)
  }
  return false
}

export type Upgrade = {
  previous: string | null // the newest version used before, as loadLastVersion; null on a first visit
  ran: string[] // the versions whose migrations ran
  failed?: string // the version whose migration failed: it and the later ones run again on the next start
}

/**
 * Brings this browser's stored data up to `current` at start: runs, in order, each migration newer than the
 * newest version used here (none on a first visit, nothing to migrate) and up to `current`, then records
 * `current`. A failed migration stops there, keeping the last version that succeeded. An older version (a tab
 * left open before a deploy, a rollback) runs nothing and never lowers the version kept.
 */
export function upgradeStore(current = APP_VERSION, migrations = MIGRATIONS): Upgrade {
  const previous = loadLastVersion()
  const ran: string[] = []
  let reached = previous ?? current
  if (compareVersions(reached, current) >= 0) {
    if (previous === null) save(current)
    return { previous, ran }
  }
  const due = migrations
    .filter((m) => compareVersions(m.version, reached) > 0 && compareVersions(m.version, current) <= 0)
    .sort((a, b) => compareVersions(a.version, b.version))
  for (const m of due) {
    try {
      m.run()
    } catch (e) {
      console.error(`Walter: the store migration to ${m.version} failed`, e)
      save(reached)
      return { previous, ran, failed: m.version }
    }
    ran.push(m.version)
    reached = m.version
  }
  save(current)
  return { previous, ran }
}

function save(version: string) {
  try {
    localStorage.setItem(VERSION_KEY, version)
  } catch {
    // storage full or off: the migrations run again next time, so they must be safe to repeat
  }
}
