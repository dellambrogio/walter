import { describe, expect, it } from 'vitest'
import { COLOR_IDS, COLORS, galleryIcon, glyphName, GLYPHS, isGallery, parseGallery } from './gallery'

/** WCAG contrast of a colour with white */
function contrast(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05)
}

describe('the icon gallery', () => {
  it('reads back every icon it makes', () => {
    for (const glyph of GLYPHS) for (const color of COLOR_IDS) expect(parseGallery(galleryIcon(glyph, color))).toEqual({ glyph, color })
  })

  it('takes nothing else from what’s stored or imported', () => {
    for (const icon of [null, undefined, 3, {}, '', 'boot', 'boot:', ':teal', 'boot:gold', 'rocket:teal', 'boot:teal:x', '🥾']) expect(isGallery(icon)).toBe(false)
  })

  it('has each glyph once', () => {
    expect(new Set(GLYPHS).size).toBe(GLYPHS.length)
  })

  it('has colours a white glyph reads on', () => {
    for (const id of COLOR_IDS) expect(contrast(COLORS[id]), id).toBeGreaterThanOrEqual(3)
  })

  it('names the glyphs', () => {
    expect(glyphName('boot')).toBe('Boot')
    expect(glyphName('mountain-snow')).toBe('Mountain snow')
  })
})
