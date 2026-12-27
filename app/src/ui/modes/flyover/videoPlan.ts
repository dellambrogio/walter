// What the Flyover's video is made of: its size, its length, the moment of each picture, its file's name. Pure, and apart
// from video.ts, which is downloaded only when a video is made.

import { hhmm } from '../../../data_providers/sbb/clock'
import type { Clock } from './clock'

export const WIDTH = 1280
export const HEIGHT = 720
export const FPS = 30
const LONGEST_S = 60 // a longer flight is played faster
const MOST_BYTES = 15e6 // WhatsApp's old limit for a video is 16 MB
const MOST_BITRATE = 4e6

/** How many pictures a flight of so many ms (at 1×) takes */
export const videoFrames = (duration: number) => Math.max(2, Math.round(Math.min(LONGEST_S, duration / 1000) * FPS))

/** The play time (ms) of a picture: the first at the start, the last at the end */
export const momentOf = (frame: number, frames: number, duration: number) => (frame / (frames - 1)) * duration

/** Bits per second, for the file to stay small enough to send */
export const bitrate = (frames: number) => Math.round(Math.min(MOST_BITRATE, (MOST_BYTES * 8) / (frames / FPS)))

/** The labels over the walker: the lunch break, a thunderstorm */
export function labelsAt({ lunch }: Clock, resting: boolean, storm: boolean): string[] {
  const labels = storm ? ['Thunderstorm likely'] : []
  if (resting && lunch) labels.unshift(`Lunch break ${hhmm(Math.round(lunch.from))}–${hhmm(Math.round(lunch.to))}`)
  return labels
}

export const videoName = (name: string) => `${name.replace(/[^\p{L}\p{N} _-]+/gu, ' ').replace(/\s+/g, ' ').trim() || 'flyover'}.mp4`

/** Whether this browser can make the video */
export async function canMakeVideo(): Promise<boolean> {
  if (typeof VideoEncoder === 'undefined') return false
  const config = { codec: 'avc1.64001f', width: WIDTH, height: HEIGHT, framerate: FPS, bitrate: MOST_BITRATE }
  return VideoEncoder.isConfigSupported(config).then((r) => r.supported === true, () => false)
}

/** How long is left, in words, from the share done and the ms it took; nothing before there's enough to tell */
export function leftWords(share: number, took: number): string {
  if (share < 0.03) return ''
  const left = (took / share) * (1 - share)
  return left < 60_000 ? 'less than a minute left' : `about ${Math.round(left / 60_000)} min left`
}
