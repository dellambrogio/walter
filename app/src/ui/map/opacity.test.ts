import { describe, expect, it } from 'vitest'
import { halfOpacity } from './opacity'

describe('half opacity, under the relief', () => {
  it('halves a number, and an unset one (1)', () => {
    expect(halfOpacity(0.8)).toBe(0.4)
    expect(halfOpacity(undefined)).toBe(0.5)
  })
  it('halves a zoom curve’s outputs, keeping it at the top (a faint fill stays faint)', () => {
    expect(halfOpacity(['interpolate', ['linear'], ['zoom'], 10, 0.02, 14, 0.03])).toEqual(['interpolate', ['linear'], ['zoom'], 10, 0.01, 14, 0.015])
    expect(halfOpacity(['step', ['zoom'], 0.13, 12, 0.2])).toEqual(['step', ['zoom'], 0.065, 12, 0.1])
    expect(halfOpacity({ stops: [[8, 0.2], [12, 0.4]] })).toEqual({ stops: [[8, 0.1], [12, 0.2]] })
  })
  it('multiplies any other expression', () => {
    const match = ['match', ['get', 'class'], 'wood', 0.13, 0.05]
    expect(halfOpacity(match)).toEqual(['*', 0.5, match])
    expect(halfOpacity(['interpolate', ['linear'], ['zoom'], 10, match, 14, 0.4])).toEqual(['interpolate', ['linear'], ['zoom'], 10, ['*', 0.5, match], 14, 0.2])
  })
})
