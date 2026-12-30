// The animated logo (media/artifacts/logo.gif, 920×320, a loop): the corporate identity's animated wordmarks (doc/typography/logos/),
// in its order, 7 seconds each, fading over, as in About (app/src/ui/dialogs/AboutLogo.tsx). Needs google-chrome and ffmpeg.
//   node media/scripts/github/logo.mjs
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch } from '../shared/cdp.mjs'

const LOGOS = ['black', 'light', 'red', 'green', 'camo', 'camo-pink', 'rainbow']
const FPS = 25, SECONDS = 7, FADE = 0.4
const TURN = 2400 // ms, the SVGs' cross-turn
const out = new URL('../../artifacts/logo.gif', import.meta.url).pathname
const work = mkdtempSync(join(tmpdir(), 'walter-logo-'))
const ffmpeg = (...args) => {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' })
  if (r.status !== 0) throw new Error('ffmpeg failed')
}

try {
  const b = await launch({ width: 460, height: 160 })
  try {
    await b.send('Emulation.setDeviceMetricsOverride', { width: 460, height: 160, deviceScaleFactor: 2, mobile: false })
    const list = []
    for (const name of LOGOS) {
      const loaded = new Promise((r) => b.on((m) => m.method === 'Page.loadEventFired' && r()))
      await b.send('Page.navigate', { url: new URL(`../../doc/typography/logos/walter-wordmark-${name}-animated.svg`, import.meta.url).href })
      await loaded
      // One turn, frame by frame, repeated: each logo starts with its cross at rest, and a quarter turn looks like none
      for (let i = 0; i < TURN / 1000 * FPS; i++) {
        const n = await b.evaluate(`(() => { const a = document.getAnimations(); a.forEach((x) => { x.pause(); x.currentTime = ${i * 1000 / FPS} }); return a.length })()`)
        if (n !== 1) throw new Error(`${name}: ${n} animations, not 1`)
        const { data } = await b.send('Page.captureScreenshot', { format: 'png' })
        writeFileSync(join(work, `${name}-${i}.png`), Buffer.from(data, 'base64'))
      }
      for (let i = 0; i < SECONDS * FPS; i++) list.push(`file '${name}-${i % (TURN / 1000 * FPS)}.png'\nduration ${1 / FPS}`)
    }
    writeFileSync(join(work, 'list.txt'), list.join('\n'))
  } finally {
    await b.close()
  }
  // Each logo's end fades into the next one's first frame, the last one's into the first's: the loop has no jump
  const fades = LOGOS.map((_, i) => {
    const from = (i + 1) * SECONDS - FADE
    return { from, next: LOGOS[(i + 1) % LOGOS.length] }
  })
  const inputs = fades.flatMap(({ next }) => ['-loop', '1', '-framerate', String(FPS), '-t', String(LOGOS.length * SECONDS), '-i', join(work, `${next}-0.png`)])
  const chain = fades.map(({ from }, i) =>
    `[${i + 1}]format=rgba,fade=in:st=${from}:d=${FADE}:alpha=1[f${i}];[v${i}][f${i}]overlay=format=gbrp:enable='gte(t,${from})*lt(t,${from + FADE})'[v${i + 1}]`).join(';')
  ffmpeg('-f', 'concat', '-safe', '0', '-i', join(work, 'list.txt'), ...inputs, '-filter_complex',
    `[0]fps=${FPS},format=gbrp[v0];${chain};[v${LOGOS.length}]split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`,
    '-t', String(LOGOS.length * SECONDS), '-loop', '0', out)
} finally {
  rmSync(work, { recursive: true, force: true })
}
