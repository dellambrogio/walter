import { describe, expect, it } from 'vitest'
import { GLYPHS } from './gallery'

describe('the icon gallery', () => {
  it('has each glyph once', () => {
    expect(new Set(GLYPHS).size).toBe(GLYPHS.length)
  })
})
