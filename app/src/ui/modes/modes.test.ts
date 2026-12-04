import { describe, expect, it } from 'vitest'
import { OVERLAYS } from '../../layers/overlays'
import { CAPABILITIES, fitToMode, isOn, MODES, OVERLAY_CAPABILITIES } from './modes'

const summer = MODES.find((m) => m.id === 'summer')!
const winter = MODES.find((m) => m.id === 'winter')!

describe('modes', () => {
  it('turns on only known capabilities, and has each stack once', () => {
    for (const mode of MODES) {
      expect(mode.capabilities.filter((c) => !CAPABILITIES.includes(c))).toEqual([])
      const stacks = mode.dock.map((s) => s.stack)
      expect(new Set(stacks).size).toBe(stacks.length)
      expect(stacks).toContain('day')
      expect(stacks).toContain('base')
    }
  })

  it('has a tile in the dock for every overlay it turns on', () => {
    for (const mode of MODES) {
      const inDock = mode.dock.flatMap((s) => s.items)
      expect(OVERLAY_CAPABILITIES.filter((c) => isOn(mode, c) && !inDock.includes(c))).toEqual([])
    }
  })

  it('knows every overlay', () => {
    expect(OVERLAYS.map((o) => o.id).filter((id) => !(OVERLAY_CAPABILITIES as readonly string[]).includes(id))).toEqual([])
  })

  it('keeps summer and winter apart', () => {
    expect(isOn(summer, 'national') && !isOn(summer, 'snowshoe')).toBe(true)
    expect(isOn(winter, 'snowshoe') && !isOn(winter, 'national')).toBe(true)
    expect(isOn(winter, 'draw')).toBe(false) // drawing routes on the summer trails
  })

  it('drops what a mode turns off, and falls back to its usual levels', () => {
    expect(fitToMode(winter, ['national', 'snowshoe'], ['trails', 'weather'])).toEqual({ levels: ['snowshoe'], overlays: ['weather'] })
    expect(fitToMode(winter, ['national'], []).levels).toEqual(['snowshoe', 'winter'])
    expect(fitToMode(summer, ['winter'], []).levels).toEqual(['national', 'regional', 'local'])
    expect(fitToMode(summer, [], []).levels).toEqual([]) // none chosen stays none
  })
})
