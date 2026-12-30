import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { InUse } from './uses'

const store = new Map<string, string>()
const post = vi.fn((_url: string, _init: RequestInit) => Promise.resolve(new Response()))
const page = { hostname: 'heywalter.ch' }
const nav = { doNotTrack: null as string | null }
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})
vi.stubGlobal('window', { location: page, dispatchEvent: () => true })
vi.stubGlobal('navigator', nav)
vi.stubGlobal('fetch', post)

const { countUse, saveCounting } = await import('./analytics')
const { usesOf } = await import('./uses')
const payloads = () => post.mock.calls.map(([, init]) => JSON.parse(init.body as string).payload)

describe('countUse', () => {
  let now = Date.UTC(2026, 0, 1, 12)
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime((now += 86_400_000)) // each test on a day of its own: a new visit
    store.clear()
    post.mockClear()
    page.hostname = 'heywalter.ch'
    nav.doNotTrack = null
  })

  it('counts the visit and each feature once, with nothing else', () => {
    countUse(['Preview'], 'id')
    countUse(['Preview', 'Plan'], 'id')
    const visit = { website: 'id', hostname: 'heywalter.ch', url: '/' }
    expect(payloads()).toEqual([visit, { ...visit, name: 'Preview' }, { ...visit, name: 'Plan' }])
  })

  it('counts a new visit on another day', () => {
    countUse(['Plan'], 'id')
    vi.setSystemTime((now += 86_400_000))
    countUse(['Plan'], 'id')
    expect(post).toHaveBeenCalledTimes(4)
  })

  it('counts nothing when switched off, asked not to track, off the site or without an id', () => {
    saveCounting(false)
    countUse(['Plan'], 'id')
    saveCounting(true)
    nav.doNotTrack = '1'
    countUse(['Plan'], 'id')
    nav.doNotTrack = null
    page.hostname = 'localhost'
    countUse(['Plan'], 'id')
    page.hostname = 'heywalter.ch'
    countUse(['Plan'], '')
    expect(post).not.toHaveBeenCalled()
  })
})

describe('usesOf', () => {
  const layers = { base: 'aerial', overlays: ['trails'], terrain: true }
  const nothing: InUse = {
    activity: { id: 'hiking' }, layers, defaults: layers, stage: false, trail: false, myHike: false,
    drawing: false, plan: false, preview: false, panorama: false, myHikesList: false,
  }

  it('names the layers chosen, not those on from the start, nor ones Walter has not', () => {
    const chosen = { base: 'light', overlays: ['trails', 'fog', 'from-a-link'], terrain: true }
    expect(usesOf({ ...nothing, layers: chosen })).toEqual(['Activity: hiking', 'Base map: light', 'Layer: fog'])
    expect(usesOf({ ...nothing, layers: { ...layers, base: 'from-a-link' } })).toEqual(['Activity: hiking'])
  })

  it("keeps a custom activity's id to this browser", () => {
    expect(usesOf({ ...nothing, activity: { id: 'c-1a2b', custom: true } })).toEqual(['Activity: custom'])
  })
})
