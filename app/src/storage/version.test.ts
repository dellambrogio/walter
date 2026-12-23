import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MIGRATIONS as ALL, type Migration } from './migrations'
import { APP_VERSION, compareVersions, loadLastVersion, releaseDate, upgradeStore } from './version'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() {
    return store.size
  },
})
vi.spyOn(console, 'error').mockImplementation(() => {})

const log: string[] = []
const step = (version: string): Migration => ({ version, run: () => void log.push(version) })
const MIGRATIONS = [step('0.2.0'), step('0.3.0'), step('1.0.0')]

describe('versions', () => {
  it("reads a data Release's date from its tag, as it stands", () => {
    expect(releaseDate('data-20261223-1152')).toBe('23 December 2026 at 11:52')
    expect(releaseDate('data-test')).toBeNull()
  })

  beforeEach(() => {
    store.clear()
    log.length = 0
  })

  it('is the one in package.json, and no migration is for a later one', () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/)
    for (const m of ALL) expect(compareVersions(m.version, APP_VERSION)).toBeLessThanOrEqual(0)
    const versions = ALL.map((m) => m.version)
    expect(versions).toEqual([...versions].sort(compareVersions))
  })

  it('compares by number, not as text', () => {
    expect(compareVersions('1.10.0', '1.9.3')).toBe(1)
    expect(compareVersions('0.2', '0.2.0')).toBe(0)
    expect(compareVersions('0.1.9', '0.2.0')).toBe(-1)
  })

  it('knows a first visit from one before versions were kept', () => {
    expect(loadLastVersion()).toBeNull()
    store.set('walter.layers.summer', '{}')
    expect(loadLastVersion()).toBe('0.0.0')
    store.set('walter.version', '0.3.0')
    expect(loadLastVersion()).toBe('0.3.0')
    store.set('walter.version', 'garbage')
    expect(loadLastVersion()).toBe('0.0.0')
  })

  it('migrates nothing on a first visit, and keeps the version', () => {
    expect(upgradeStore('0.3.0', MIGRATIONS)).toEqual({ previous: null, ran: [] })
    expect(log).toEqual([])
    expect(store.get('walter.version')).toBe('0.3.0')
  })

  it('runs, in order and once, the migrations between the last version used and this one', () => {
    store.set('walter.origin', '{}') // from before versions were kept
    expect(upgradeStore('0.3.0', [MIGRATIONS[1], MIGRATIONS[0], MIGRATIONS[2]])).toEqual({ previous: '0.0.0', ran: ['0.2.0', '0.3.0'] })
    expect(store.get('walter.version')).toBe('0.3.0')
    expect(upgradeStore('0.3.0', MIGRATIONS).ran).toEqual([])
    expect(upgradeStore('1.0.1', MIGRATIONS)).toEqual({ previous: '0.3.0', ran: ['1.0.0'] })
    expect(log).toEqual(['0.2.0', '0.3.0', '1.0.0'])
  })

  it('never goes back to an older version', () => {
    store.set('walter.version', '1.0.0')
    expect(upgradeStore('0.3.0', MIGRATIONS).ran).toEqual([])
    expect(store.get('walter.version')).toBe('1.0.0')
  })

  it('stops at a failed migration and tries it again next time', () => {
    store.set('walter.version', '0.1.0')
    const broken = { version: '0.3.0', run: () => { throw new Error('no') } }
    expect(upgradeStore('1.0.0', [MIGRATIONS[0], broken, MIGRATIONS[2]])).toEqual({ previous: '0.1.0', ran: ['0.2.0'], failed: '0.3.0' })
    expect(store.get('walter.version')).toBe('0.2.0')
    expect(upgradeStore('1.0.0', MIGRATIONS).ran).toEqual(['0.3.0', '1.0.0'])
  })
})
