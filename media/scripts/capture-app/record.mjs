// Records the app demo (media/artifacts/walter.mp4, media/artifacts/walter.gif) from the live site
// following media/scripts/capture-app/script.md, in a fresh headless Chrome (no personal data):
//   Precondition: start station set to Zürich HB
//   1. Suggestion of the day & multiple activities (Winter hiking -> Hiking)
//   2. 3D Alpine terrain front and center (Via Alpina stage 11, aerial base map)
//   3. Weather in 3D: Fog, Clouds, Sunlight
//   4. Planning overview: transport (from Zürich HB) + hike + weather
//   5. 3D flyover (skips loading frames until Cesium terrain is ready)
//   6. Share
//
// Writes the frames and their times into a work folder; encode.sh then makes the video and the GIF.
//   node media/scripts/capture-app/record.mjs media/.tmp/walter-demo && media/scripts/capture-app/encode.sh media/.tmp/walter-demo
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { launch, sleep } from '../shared/cdp.mjs'

const work = process.argv[2]
if (!work) throw new Error('usage: node record.mjs <work folder>')
const frameDir = join(work, 'frames')

const W = 1280, H = 800
const SITE = 'https://heywalter.ch/'
const ZURICH = { name: 'Zürich HB', lon: 8.540192, lat: 47.378177 }

rmSync(frameDir, { recursive: true, force: true })
mkdirSync(frameDir, { recursive: true })
const b = await launch({ width: W, height: H, scheme: 'dark' })
process.on('uncaughtException', async (e) => { console.error(e); await b.close(); process.exit(1) })
process.on('unhandledRejection', async (e) => { console.error(e); await b.close(); process.exit(1) })
const js = (s) => b.evaluate(s)

await b.send('Page.navigate', { url: `${SITE}#map=7.25/46.78/8.23&base=light&ov=trails&activity=hiking` })
await sleep(3000)
// Preconditions: no onboarding modal, Zürich HB as start station
await js(`localStorage.removeItem('walter.onboarding')`)
await js(`localStorage.setItem('walter.origin', ${JSON.stringify(JSON.stringify(ZURICH))})`)
await b.send('Page.reload')
await sleep(5500)
await js(readFileSync(new URL('../shared/findmap.js', import.meta.url), 'utf8'))

const waitIdle = (maxMs = 4000) => js(`new Promise((res) => {
  const m = window.__map
  if (!m) return res(false)
  let done = false
  const finish = () => { if (!done) { done = true; res(true) } }
  m.once('idle', finish)
  setTimeout(finish, ${maxMs})
})`)

const injectCursor = () => js(`(() => {
  if (document.getElementById('rec-cursor')) return
  const c = document.createElement('div'); c.id = 'rec-cursor'
  c.innerHTML = '<svg width="22" height="26" viewBox="0 0 22 26"><path d="M2 2 L2 21 L7 16.5 L10.5 24 L14 22.5 L10.5 15 L17.5 15 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>'
  Object.assign(c.style, { position: 'fixed', left: '0', top: '0', zIndex: 2147483647, pointerEvents: 'none', transform: 'translate(640px, 500px)', transition: 'scale 0.12s' })
  document.body.appendChild(c)
})()`)
await injectCursor()
await waitIdle(5000)

// Screencast with a recording gate so loading waits can be cut out cleanly
let recording = true
const frames = []
b.on((m) => {
  if (m.method !== 'Page.screencastFrame') return
  if (recording) {
    const n = frames.length
    writeFileSync(join(frameDir, `${String(n).padStart(5, '0')}.jpg`), Buffer.from(m.params.data, 'base64'))
    frames.push(m.params.metadata.timestamp)
  }
  b.send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {})
})
await b.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 })

let pos = { x: 640, y: 500 }
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
async function move(x, y, ms = 420) {
  const from = { ...pos }, steps = Math.max(5, Math.round(ms / 40))
  for (let i = 1; i <= steps; i++) {
    const t = ease(i / steps)
    const p = { x: from.x + (x - from.x) * t, y: from.y + (y - from.y) * t }
    await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y })
    await js(`(() => { const c = document.getElementById('rec-cursor'); if (c) c.style.transform = 'translate(${p.x - 2}px, ${p.y - 2}px)' })()`)
    await sleep(ms / steps)
  }
  pos = { x, y }
}
async function click(x, y, ms) {
  await move(x, y, ms)
  await sleep(90)
  await js(`(() => { const c = document.getElementById('rec-cursor'); if (c) c.style.scale = '0.8' })()`)
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
  await sleep(60)
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
  await js(`(() => { const c = document.getElementById('rec-cursor'); if (c) c.style.scale = '1' })()`)
  await sleep(160)
}
async function findAt(expr) {
  return js(`(() => { const el = ${expr}; if (!el) return null; el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(); if (!r.width || !r.height) return null; return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
}
async function clickOn(expr, label, ms = 420) {
  const p = await findAt(expr)
  if (!p) throw new Error(`Missing element for "${label}": ${expr}`)
  await click(p.x, p.y, ms)
  console.log('✓', label)
}
async function optionalClick(expr, label, ms = 400) {
  const p = await findAt(expr)
  if (!p) { console.log('– skipped', label); return false }
  await click(p.x, p.y, ms)
  console.log('✓', label)
  return true
}
const byAria = (exact) => `[...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || '') === ${JSON.stringify(exact)})`
const byText = (text) => `[...document.querySelectorAll('button')].find((b) => b.textContent.trim().includes(${JSON.stringify(text)}))`
const dockByTip = (tip) => `[...document.querySelectorAll('.layer-dock button.dock-item')].find((b) => (b.getAttribute('data-tip') || '').startsWith(${JSON.stringify(tip)}))`

// 1. Suggestion of the day + multiple activities
await sleep(900)
await optionalClick(byAria('Close the good hikes'), 'close initial suggestion modal', 400)
await sleep(250)

await clickOn(dockByTip('Activity:'), 'open activity switcher', 400)
await sleep(200)
await clickOn(`[...document.querySelectorAll('.activity-choices button[role="radio"]')].find((b) => b.textContent.includes('Winter'))`, 'switch to Winter hiking', 350)
await waitIdle(2000); await sleep(800)

await clickOn(dockByTip('Activity:'), 'open activity switcher', 350)
await sleep(200)
await clickOn(`[...document.querySelectorAll('.activity-choices button[role="radio"]')].find((b) => b.textContent.includes('Hiking'))`, 'switch to Hiking', 350)
await waitIdle(1500)

// 2. Open dramatic Alpine stage (Via Alpina stage 11 on aerial base map) with loading frames paused
recording = false
await b.send('Page.navigate', { url: `${SITE}#stage=1.11&map=11.7/46.605/7.955/168/58&base=aerial&ov=trails&3d=1&activity=hiking` })
await sleep(5500)
await js(readFileSync(new URL('../shared/findmap.js', import.meta.url), 'utf8'))
await injectCursor()
await waitIdle(6000)
await sleep(1000)
recording = true
console.log('✓ Alpine 3D hero loaded (Via Alpina 11)')

// Smooth 3D orbit toward Eiger, Mönch & Jungfrau
await js(`(() => {
  const m = window.__map; if (!m) return
  m.easeTo({ center: [7.945, 46.595], zoom: 12.1, bearing: -165, pitch: 60, duration: 2800 })
})()`)
await sleep(3200)

// 3. Weather in 3D: Fog, Clouds, Sunlight
const weatherBtn = dockByTip('Weather')
await clickOn(weatherBtn, 'open weather popover', 450)
await sleep(250)
await optionalClick(byText('Fog'), 'toggle Fog', 320)
await waitIdle(2000); await sleep(1500)
await optionalClick(byText('Clouds'), 'toggle Clouds', 320)
await waitIdle(2000); await sleep(1500)
await optionalClick(byText('Sunlight'), 'toggle Sunlight', 320)
await waitIdle(2000); await sleep(1600)
await clickOn(weatherBtn, 'close weather popover', 320)
await sleep(300)

// 4. Planning overview: transport (from Zürich HB) + hike + weather
const scrolledPlan = await js(`(() => {
  const plan = document.querySelector('.plan')
  if (!plan) return false
  plan.scrollIntoView({ behavior: 'smooth', block: 'start' })
  return true
})()`)
console.log(scrolledPlan ? '✓ scroll to Plan' : '– Plan section not found')
await sleep(3200)

// 5. 3D flyover (wait out Cesium terrain load with recording paused)
await clickOn(`document.querySelector('button.flyover-button')`, 'open Flyover', 450)
await sleep(600)
recording = false
const ready = await js(`new Promise((res) => {
  const start = Date.now()
  const tick = () => {
    const btn = document.querySelector('.flyover-play')
    if (btn && !btn.disabled) return res(true)
    if (Date.now() - start > 25000) return res(false)
    setTimeout(tick, 300)
  }
  tick()
})`)
console.log(ready ? '✓ Flyover terrain ready' : '– Flyover terrain timed out (25s)')
if (ready) {
  await sleep(600)
  recording = true
  await optionalClick(byAria('Play'), 'start Flyover playback', 350)
  await sleep(6500)
} else {
  recording = true
}
await clickOn(byAria('Close the flyover'), 'close Flyover', 400)
await sleep(350)

// 6. Share
await clickOn(`document.querySelector('button.share')`, 'click Share', 420)
await sleep(1400)

await b.send('Page.stopScreencast')
await sleep(250)
writeFileSync(join(work, 'times.json'), JSON.stringify(frames))
console.log(frames.length, 'frames', frames.length ? (frames.at(-1) - frames[0]).toFixed(1) : '0.0', 's')
await b.close()
