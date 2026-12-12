// Records the README demo (assets/walter.mp4, assets/walter.gif) from the live site, in a fresh headless Chrome (no personal
// data): search, a stage in 3D, the trail closures, drawing and saving a hike. Writes the frames and their
// times into a work folder; encode.sh then makes the video and the GIF.
//   node tools/demo/record.mjs /tmp/walter-demo && tools/demo/encode.sh /tmp/walter-demo
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { launch, sleep } from './cdp.mjs'

const work = process.argv[2]
if (!work) throw new Error('usage: node record.mjs <work folder>')
const frameDir = join(work, 'frames')

const W = 1280, H = 800
const SITE = 'https://dellambrogio.github.io/walter/'
rmSync(frameDir, { recursive: true, force: true })
mkdirSync(frameDir, { recursive: true })
const b = await launch({ width: W, height: H, scheme: 'dark' }) // the system's dark look
process.on('uncaughtException', async (e) => { console.error(e); await b.close(); process.exit(1) })
process.on('unhandledRejection', async (e) => { console.error(e); await b.close(); process.exit(1) })
const js = (s) => b.evaluate(s)

await b.send('Page.navigate', { url: `${SITE}#map=7.25/46.78/8.23&base=light&ov=trails` })
await sleep(4000)
// A first visit opens the Welcome panel: closed as a visitor would close it, then the page loaded again
await js(`localStorage.removeItem('walter.onboarding')`)
await b.send('Page.reload')
await sleep(7000)
await js(readFileSync(new URL('./findmap.js', import.meta.url), 'utf8'))
// A cursor drawn into the page (headless has none)
await js(`(() => {
  const c = document.createElement('div'); c.id = 'rec-cursor'
  c.innerHTML = '<svg width="22" height="26" viewBox="0 0 22 26"><path d="M2 2 L2 21 L7 16.5 L10.5 24 L14 22.5 L10.5 15 L17.5 15 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>'
  Object.assign(c.style, { position: 'fixed', left: '0', top: '0', zIndex: 2147483647, pointerEvents: 'none', transform: 'translate(640px, 600px)', transition: 'scale 0.12s' })
  document.body.appendChild(c)
})()`)

// Screencast: keep every frame with its time
const frames = []
b.on((m) => {
  if (m.method !== 'Page.screencastFrame') return
  const n = frames.length
  writeFileSync(join(frameDir, `${String(n).padStart(5, '0')}.jpg`), Buffer.from(m.params.data, 'base64'))
  frames.push(m.params.metadata.timestamp)
  b.send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {})
})
await b.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: W, maxHeight: H, everyNthFrame: 1 })

let pos = { x: 640, y: 600 }
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
async function move(x, y, ms = 600) {
  const from = { ...pos }, steps = Math.max(6, Math.round(ms / 45))
  for (let i = 1; i <= steps; i++) {
    const t = ease(i / steps)
    const p = { x: from.x + (x - from.x) * t, y: from.y + (y - from.y) * t }
    await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y })
    await js(`document.getElementById('rec-cursor').style.transform = 'translate(${p.x - 2}px, ${p.y - 2}px)'`)
    await sleep(ms / steps)
  }
  pos = { x, y }
}
async function click(x, y, ms) {
  await move(x, y, ms)
  await sleep(150)
  await js(`document.getElementById('rec-cursor').style.scale = '0.8'`)
  await b.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
  await sleep(80)
  await b.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
  await js(`document.getElementById('rec-cursor').style.scale = '1'`)
  await sleep(250)
}
// The centre of an element found by a JS expression (scrolled into view first)
async function at(expr) {
  const r = await js(`(() => { const el = ${expr}; if (!el) return null; el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
  if (!r) throw new Error(`not found: ${expr}`)
  return r
}
const clickOn = async (expr, ms) => { const p = await at(expr); await click(p.x, p.y, ms) }
const byLabel = (start) => `[...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || '').startsWith(${JSON.stringify(start)}))`
const byText = (...parts) => `[...document.querySelectorAll('button')].find((b) => ${JSON.stringify(parts)}.every((p) => b.textContent.includes(p)))`
const project = (lon, lat) => js(`(({ x, y }) => ({ x, y }))(window.__map.project([${lon}, ${lat}]))`)
async function type(text) {
  for (const ch of text) { await b.send('Input.insertText', { text: ch }); await sleep(90) }
}

// 1. Search, pick Via Alpina stage 11
await sleep(800)
await clickOn(`document.querySelector('input[placeholder^="Search"]')`, 700)
await type('Via Alpina')
await sleep(900)
await clickOn(byText('Via Alpina', 'Grindelwald', 'Lauterbrunnen'), 600)
await sleep(3000)
await clickOn(byLabel('Hide results'), 600)
await sleep(800)

// 2. 3D, turned a little
await clickOn(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '3D')`, 900)
await sleep(300)
await js(`void window.__map.easeTo({ center: [7.93, 46.615], zoom: 12.2, bearing: -20, pitch: 55, duration: 3200 })`)
await sleep(5500)
await clickOn(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '2D')`, 700)
await sleep(1500)

// 3. Hiking trails: closures & detours; a click on one
await clickOn(byLabel('Hiking trails'), 900)
await sleep(700)
await clickOn(byText('Closures & detours'), 500)
await sleep(900)
await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await js(`void window.__map.easeTo({ center: [7.9315, 46.6125], zoom: 13.3, bearing: 0, pitch: 0, padding: { left: 0, right: 380, top: 0, bottom: 0 }, duration: 1800 })`)
await sleep(2800)
const closure = await project(7.931483, 46.614824)
await click(closure.x, closure.y, 900)
await sleep(3000)

// 4. My Hikes: draw a hike from Grütschalp to Mürren, save it
await clickOn(byLabel('Close closure'), 700)
await clickOn(byLabel('My Hikes'), 800)
await sleep(600)
await clickOn(byText('Draw new hike'), 500)
await js(`void window.__map.fitBounds([[7.866, 46.553], [7.912, 46.606]], { padding: { top: 90, bottom: 110, left: 30, right: 60 }, duration: 1500 })`)
await sleep(2200)
for (const [lon, lat] of [[7.8807, 46.6012], [7.8866, 46.5865], [7.8921, 46.5612]]) {
  const p = await project(lon, lat)
  await click(p.x, p.y, 700)
  await sleep(1200)
}
await sleep(1800)
await clickOn(byLabel('Save to My Hikes'), 900)
await sleep(2500)
await move(1000, 560, 700)
await sleep(1500)

await b.send('Page.stopScreencast')
await sleep(300)
writeFileSync(join(work, 'times.json'), JSON.stringify(frames))
console.log(frames.length, 'frames', (frames.at(-1) - frames[0]).toFixed(1), 's')
await b.close()
