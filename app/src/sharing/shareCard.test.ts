import { describe, expect, it } from 'vitest'
import { profilePoints, wrap } from './shareCard'

const measure = (text: string) => text.length

describe('shareCard', () => {
  it('wraps a name, and cuts what does not fit', () => {
    expect(wrap('Lenk → Adelboden', 20, 3, measure)).toEqual(['Lenk → Adelboden'])
    expect(wrap('Via Alpina, stage 12: Lenk → Adelboden', 14, 3, measure)).toEqual(['Via Alpina,', 'stage 12: Lenk', '→ Adelboden'])
    expect(wrap('Via Alpina, stage 12: Lenk → Adelboden', 14, 2, measure)).toEqual(['Via Alpina,', 'stage 12: Len…'])
    expect(wrap('Donaudampfschiff', 8, 2, measure)).toEqual(['Donauda…'])
    expect(wrap('', 8, 2, measure)).toEqual([])
  })

  it('fits the profile in its box, a flat line without one', () => {
    const box = { x: 10, y: 20, w: 100, h: 50 }
    expect(profilePoints([500, 1000, 750], box)).toEqual([[10, 70], [60, 20], [110, 45]])
    expect(profilePoints([500, 510], box)).toEqual([[10, 70], [110, 65]])
    expect(profilePoints(undefined, box)).toEqual([[10, 45], [110, 45]])
  })
})
