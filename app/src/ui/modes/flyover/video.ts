// The Flyover as a video to share: an MP4 (H.264, so that it plays in WhatsApp and nearly everywhere) made in the browser,
// picture by picture, each once its terrain is there: smooth however slow the computer is. The name, the clock, the
// labels and the data's credits are drawn into it. Loaded only when a video is made.

import { CanvasSource, BufferTarget, Mp4OutputFormat, Output, Quality } from 'mediabunny'
import { hhmm } from '../../../data_providers/sbb/clock'
import type { Clock } from './clock'
import type { Scene, SunAt } from './scene'
import { bitrate, FPS, HEIGHT, labelsAt, momentOf, videoFrames, WIDTH } from './videoPlan'

const FIRST_WAIT_MS = 15_000 // the longest the first picture's terrain is waited for
const WAIT_MS = 2500 // and any other's

export type Shot = { scene: Scene; name: string; clock: Clock; sun: SunAt; credits: string }

/** The video's file. `onProgress` gets the share done (0–1); aborted, it throws, and the scene is as it was */
export async function makeVideo({ scene, name, clock, sun, credits }: Shot, onProgress: (share: number) => void, signal: AbortSignal): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d', { alpha: false })!
  const frames = videoFrames(clock.duration)
  const target = new BufferTarget()
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target })
  const source = new CanvasSource(canvas, { codec: 'avc', quality: new Quality({ bitrate: bitrate(frames) }) })
  output.addVideoTrack(source, { frameRate: FPS })
  const film = scene.film(WIDTH, HEIGHT)
  try {
    await output.start()
    for (let i = 0; i < frames; i++) {
      signal.throwIfAborted()
      const { share, minute, lunch } = clock.at(momentOf(i, frames, clock.duration))
      await film.frame({ share, minute, sunAt: sun, seconds: i / FPS, wait: i ? WAIT_MS : FIRST_WAIT_MS }, (picture, storm) => {
        ctx.drawImage(picture, 0, 0, WIDTH, HEIGHT)
        write(ctx, { name, time: hhmm(Math.round(minute)), labels: labelsAt(clock, lunch, storm), credits })
      })
      signal.throwIfAborted()
      await source.add(i / FPS, 1 / FPS)
      onProgress((i + 1) / frames)
    }
    await output.finalize()
    return new Blob([target.buffer!], { type: 'video/mp4' })
  } catch (e) {
    await output.cancel().catch(() => {})
    throw e
  } finally {
    film.end()
  }
}

type Words = { name: string; time: string; labels: string[]; credits: string }

/** The words over a picture, as on the screen: the name top left, the clock bottom right over the credits, the labels in the middle */
function write(ctx: CanvasRenderingContext2D, { name, time, labels, credits }: Words) {
  const font = getComputedStyle(document.body).fontFamily
  const pill = (text: string, size: number, weight: number, place: (w: number, h: number) => [number, number]) => {
    ctx.font = `${weight} ${size}px ${font}`
    const [w, h] = [Math.min(ctx.measureText(text).width, WIDTH - 100) + size * 1.4, size * 1.8]
    const [x, y] = place(w, h)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 10)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.fillText(text, x + size * 0.7, y + h / 2, WIDTH - 100)
  }
  ctx.textBaseline = 'middle'
  pill(name, 26, 600, () => [24, 24])
  pill(time, 34, 700, (w, h) => [WIDTH - 24 - w, HEIGHT - 48 - h])
  labels.forEach((text, i) => pill(text, 26, 600, (w) => [(WIDTH - w) / 2, HEIGHT * 0.62 + i * 56]))
  ctx.font = `400 16px ${font}`
  ctx.shadowColor = '#000'
  ctx.shadowBlur = 4
  ctx.fillText(credits, WIDTH - 24 - ctx.measureText(credits).width, HEIGHT - 24)
  ctx.shadowBlur = 0
}
