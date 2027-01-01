// The taps and the typing of the scenarios that go through the lists, the card and Plan (metrics.mjs), done as a visitor's:
// real input through Chrome, so that it can tell how long each took to be answered (Slowest answer).

import { sleep } from '../../media/scripts/shared/cdp.mjs'

const HIKES = '.m-tabs button:has-text("Hikes")'
// A wide window opens on Hikes. A tap that changes nothing isn't measured: Chrome counts it until the next thing that's drawn, the next step's
const IN_HIKES = '.m-tabs [aria-current]:has-text("Hikes")'
const EXPLORE = '.m-tabs button:has-text("Explore")'
const DAY = '.m-steps li:nth-child(2) [aria-current="step"]'
const NEXT = '.m-plan .m-foot .m-main:has-text("Next")'
const ROW = '.m-hikes .m-hike'

// Each step waits for what it's about; unless: not done if that's there already (a wide window's card opens with its details).
// Each journey: before (until what's measured is on the screen), scroll (what's scrolled as `Moving`), after (the rest of the way)
export const JOURNEYS = {
  list: {
    before: [
      { tap: HIKES, unless: IN_HIKES }, { see: ROW },
      { type: 'rigi', in: '.m-search input' }, { see: '.place-results' }, { clear: '.m-search input' },
      { tap: '.m-chips button:has-text("Easy going")' }, { see: '.m-chips [aria-pressed="true"]' },
      { tap: '.m-chips button:has-text("Easy going")' }, { see: ROW },
    ],
    scroll: ROW,
    after: [],
  },
  card: {
    before: [{ tap: HIKES, unless: IN_HIKES }, { tap: ROW }, { see: DAY }, // from the list straight to its plan
      // its card is in the tab Explore, in a wide window in Hikes
      { tap: HIKES, unless: EXPLORE }, { tap: EXPLORE, unless: '.m-card' }, { see: '.m-card .m-lead' }, { tap: '.m-card button:has-text("Details")', unless: '.m-card.open' }, { see: '.m-card.open' }],
    scroll: '.m-card.open h3',
    after: [],
  },
  plan: {
    before: [{ tap: '.m-tabs button:has-text("Plan")' }, { see: '.m-plan .m-hike' }],
    scroll: '.m-plan .m-hike',
    after: [
      { tap: '.m-plan .m-hike' }, { see: DAY }, { tap: '.m-plan .m-day:nth-child(2)' }, { tap: NEXT },
      { see: '.m-steps li:nth-child(3) [aria-current="step"]' }, { tap: NEXT },
      { see: '.m-steps li:nth-child(4) [aria-current="step"]' },
    ],
  },
}

/** In the page: window.__find, the first element shown that a selector (with :has-text("…") at its end, or not) finds;
 *  window.__scroll, which scrolls what holds it, down and up again at its ends, for `ms`; window.__answers, every tap
 *  and key that took over 16 ms to show something: what it was, how long it waited for the main thread and kept it at work */
export const IN_PAGE = `
  window.__answers = []
  new PerformanceObserver((l) => window.__answers.push(...l.getEntries().filter((e) => e.interactionId).map((e) => ({
    ms: e.duration, waited: Math.round(e.processingStart - e.startTime), worked: Math.round(e.processingEnd - e.processingStart), at: Math.round(e.startTime),
    what: e.name + ' ' + (e.target?.getAttribute?.('aria-label') || e.target?.placeholder || e.target?.textContent || e.target?.nodeName || 'gone').trim().slice(0, 30),
  })))).observe({ type: 'event', durationThreshold: 16, buffered: true })
  window.__find = (selector) => {
    const [, css, text] = /^(.*?)(?::has-text\\("(.*)"\\))?$/.exec(selector)
    return [...document.querySelectorAll(css)].find((e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 0 && !e.disabled && (!text || e.textContent.trim().startsWith(text)))
  }
  window.__scroll = async (selector, ms) => {
    let box = window.__find(selector)
    while (box && !(box.scrollHeight > box.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement
    if (!box) throw new Error('nothing to scroll around ' + selector)
    const start = performance.now()
    let last = start, way = 1, at = box.scrollTop
    while (last - start < ms) {
      const now = await new Promise(requestAnimationFrame)
      at += way * (now - last) * 0.9 // px per ms
      last = now
      const end = box.scrollHeight - box.clientHeight
      if (at >= end) { at = end; way = -1 } else if (at <= 0) { at = 0; way = 1 }
      box.scrollTop = at
    }
  }`

/** Goes through the steps, each once what it's about is on the screen; b: the browser (cdp.mjs), touch: tapped with a finger */
export async function go(b, steps, touch) {
  const until = async (selector) => {
    for (const t0 = Date.now(); Date.now() - t0 < 30_000; await sleep(50)) if (await b.evaluate(`!!window.__find(${JSON.stringify(selector)})`)) return
    throw new Error(`not on the page after 30 s: ${selector}`)
  }
  const tap = async (selector) => {
    await until(selector)
    const place = () => b.evaluate(`(() => {
      const e = window.__find(${JSON.stringify(selector)})
      if (!e) return null
      e.scrollIntoView({ block: 'nearest' })
      const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2
      return { x, y, free: e.contains(document.elementFromPoint(x, y)) }
    })()`)
    // still, and with nothing over it: a sheet or a card slides in
    let at = null
    for (const t0 = Date.now(); ; await sleep(100)) {
      const now = await place()
      if (now?.free && at && now.x === at.x && now.y === at.y) break
      if (Date.now() - t0 > 10_000) throw new Error(`can't be tapped: ${selector}`)
      at = now
    }
    const { x, y } = at
    if (touch) {
      await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } else {
      await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
      for (const type of ['mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
    }
    await sleep(500)
  }
  const key = async (k, more = {}) => {
    await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, ...(k.length === 1 ? { text: k } : {}), ...more })
    await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, ...more })
    await sleep(120)
  }
  for (const s of steps) {
    if (s.see) await until(s.see)
    else if (s.tap) {
      if (!s.unless || !(await b.evaluate(`!!window.__find(${JSON.stringify(s.unless)})`))) await tap(s.tap)
    }
    else if (s.type) {
      await tap(s.in)
      for (const k of s.type) await key(k)
    } else if (s.clear) {
      const n = await b.evaluate(`window.__find(${JSON.stringify(s.clear)}).value.length`)
      for (let i = 0; i < n; i++) await key('Backspace', { code: 'Backspace', windowsVirtualKeyCode: 8 })
    }
  }
}
