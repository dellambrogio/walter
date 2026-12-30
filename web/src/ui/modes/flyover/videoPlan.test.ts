import { describe, expect, it } from 'vitest'
import type { Clock } from './clock'
import { bitrate, FPS, labelsAt, leftWords, momentOf, videoFrames, videoName } from './videoPlan'

describe("the flyover's video", () => {
  it('is as long as the flight, a minute at most, from its start to its end', () => {
    expect(videoFrames(43_000)).toBe(43 * FPS)
    const frames = videoFrames(123_000)
    expect(frames).toBe(60 * FPS)
    expect(momentOf(0, frames, 123_000)).toBe(0)
    expect(momentOf(frames - 1, frames, 123_000)).toBe(123_000)
  })

  it('is small enough to send', () => {
    for (const s of [10, 40, 60]) expect((bitrate(s * FPS) * s) / 8).toBeLessThanOrEqual(15e6)
  })

  it('says when it is lunch and when a thunderstorm is likely, both at once too', () => {
    const clock = { lunch: { from: 725, to: 770 } } as Clock
    expect(labelsAt(clock, false, false)).toEqual([])
    expect(labelsAt(clock, true, true)).toEqual(['Lunch break 12:05–12:50', 'Thunderstorm likely'])
  })

  it('has a file name any system takes', () => {
    expect(videoName('Grindelwald – Lauterbrunnen: 1/2')).toBe('Grindelwald Lauterbrunnen 1 2.mp4')
    expect(videoName('???')).toBe('flyover.mp4')
  })

  it('tells how long is left once it can', () => {
    expect(leftWords(0.01, 1000)).toBe('')
    expect(leftWords(0.25, 60_000)).toBe('about 3 min left')
    expect(leftWords(0.9, 60_000)).toBe('less than a minute left')
  })
})
