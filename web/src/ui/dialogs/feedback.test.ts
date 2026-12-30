import { describe, expect, it } from 'vitest'
import { feedbackUrl } from './feedback'

describe('feedbackUrl', () => {
  it('gives the form the version and the activity', () => {
    const url = new URL(feedbackUrl('embed', '0.9.0', { id: 'hiking', custom: undefined }))
    expect(url.origin + url.pathname).toBe('https://tally.so/embed/8Nelro')
    expect(url.searchParams.get('version')).toBe('0.9.0')
    expect(url.searchParams.get('activity')).toBe('hiking')
    expect(url.searchParams.get('hideTitle')).toBe('1')
  })

  it('opens the same form as a page of its own', () => {
    expect(feedbackUrl('page', '0.9.0', { id: 'hiking', custom: undefined })).toBe('https://tally.so/r/8Nelro?version=0.9.0&activity=hiking')
  })

  it("never tells a custom activity's id", () => {
    expect(new URL(feedbackUrl('page', '0.9.0', { id: 'c-1a2b', custom: true })).searchParams.get('activity')).toBe('custom')
  })
})
