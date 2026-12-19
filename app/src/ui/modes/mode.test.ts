import { describe, expect, it } from 'vitest'
import { allows, modeOf } from './mode'

describe('modeOf', () => {
  it('is Navigation by default', () => {
    expect(modeOf({ previewing: false, drawing: false })).toBe('navigation')
  })
  it('is Edit while a hike is drawn', () => {
    expect(modeOf({ previewing: false, drawing: true })).toBe('edit')
  })
  it('is Preview while one plays, whatever else', () => {
    expect(modeOf({ previewing: true, drawing: false })).toBe('preview')
    expect(modeOf({ previewing: true, drawing: true })).toBe('preview')
  })
})

describe('allows', () => {
  it('lets Navigation do everything', () => {
    expect(allows('navigation')).toEqual({ mapClicks: true, draw: true, panorama: true, preview: true })
  })
  it('keeps the Panorama and Preview out of Edit', () => {
    const edit = allows('edit')
    expect(edit.panorama).toBe(false)
    expect(edit.preview).toBe(false)
    expect(edit.draw).toBe(true) // Draw's tile leaves the drawing
  })
  it('lets nothing else start in Preview, and the map opens nothing', () => {
    expect(allows('preview')).toEqual({ mapClicks: false, draw: false, panorama: false, preview: false })
  })
})
