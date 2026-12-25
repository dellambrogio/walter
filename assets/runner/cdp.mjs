// Minimal Chrome DevTools Protocol driver: headless Chrome, one page, a fake cursor, screencast frames.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// gpu: the machine's own GPU (frame rates mean something), else SwiftShader (the same picture on any machine);
// scheme: the system's look the page sees (prefers-color-scheme: 'dark' or 'light'), else Chrome's own
// --disable-accelerated-2d-canvas avoids Chrome's Skia SharedContextState GPU crash alongside WebGL2 3D maps on Intel Mesa
export async function launch({ width, height, gpu = false, scheme, port = 9300 + Math.floor(Math.random() * 600) }) {
  const profile = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'walter-rec-'))
  const chrome = spawn('google-chrome', [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${width},${height}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
    ...(gpu ? ['--enable-gpu', '--ignore-gpu-blocklist', '--disable-accelerated-2d-canvas'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']),
    'about:blank',
  ], { stdio: 'ignore', detached: true })
  let targets
  for (let i = 0; i < 50; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.some((t) => t.type === 'page')) break } catch {}
    await sleep(200)
  }
  const page = targets.find((t) => t.type === 'page')
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))
  let id = 0
  const pending = new Map()
  const listeners = []
  ws.addEventListener('message', (e) => {
    const msg = JSON.parse(e.data)
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id)
      pending.delete(msg.id)
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result)
    } else if (msg.method) listeners.forEach((l) => l(msg))
  })
  const send = (method, params = {}) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })) })
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  if (scheme) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  return { send, evaluate, on: (f) => listeners.push(f), close: async () => { try { await send('Browser.close') } catch {} ws.close(); try { process.kill(-chrome.pid) } catch {} await sleep(500); rmSync(profile, { recursive: true, force: true }) } }
}
