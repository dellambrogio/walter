// Minimal Chrome DevTools Protocol driver: headless Chrome, one page, a fake cursor, screencast frames.
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Stops Chrome (its process group, $1) and deletes its profile ($2) once its stdin closes: on close(), or when this process
// ends in any way, even a crash or a kill -9, as Chrome is detached and would outlive it. Its main process is asked first,
// then what's left of the group is killed. Chrome leaves its lock's folder in the temporary folder: the profile links to it
const REAPER = `cat >/dev/null
lock=$(dirname "$(readlink "$2/SingletonSocket")")
kill -TERM "$1" 2>/dev/null
i=0; while [ $i -lt 30 ] && kill -0 "-$1" 2>/dev/null; do sleep 0.1; i=$((i+1)); done
kill -KILL "-$1" 2>/dev/null
case "$lock" in */com.google.Chrome.*|*/.com.google.Chrome.*) rm -rf -- "$lock";; esac
rm -rf -- "$2" || { sleep 1; rm -rf -- "$2"; }`

function reaper(pid, profile) {
  const child = spawn('sh', ['-c', REAPER, 'sh', String(pid), profile], { stdio: ['pipe', 'ignore', 'ignore'], detached: true })
  const done = new Promise((r) => child.once('exit', r))
  child.unref()
  child.stdin.unref()
  return () => { child.ref(); child.stdin.end(); return done }
}

// gpu: the machine's own GPU (frame rates mean something), else SwiftShader (the same picture on any machine);
// scheme: the system's look the page sees (prefers-color-scheme: 'dark' or 'light'), else Chrome's own
// --disable-accelerated-2d-canvas avoids Chrome's Skia SharedContextState GPU crash alongside WebGL2 3D maps on Intel Mesa
export async function launch({ width, height, gpu = false, scheme, port = 9300 + Math.floor(Math.random() * 600) }) {
  const profile = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'walter-rec-'))
  const chrome = spawn('google-chrome', [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${width},${height}`,
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-component-update', '--hide-scrollbars', '--mute-audio',
    ...(gpu ? ['--enable-gpu', '--ignore-gpu-blocklist', '--disable-accelerated-2d-canvas'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']),
    'about:blank',
  ], { stdio: 'ignore', detached: true })
  const reap = reaper(chrome.pid, profile)
  try {
    return await connect({ width, height, scheme, port, reap })
  } catch (e) {
    await reap()
    throw e
  }
}

async function connect({ width, height, scheme, port, reap }) {
  let targets
  for (let i = 0; i < 125; i++) { // 25 s: GitHub's machine took over 10 s to start four at once (cdp.test.mjs)
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.some((t) => t.type === 'page')) break } catch {}
    await sleep(200)
  }
  const page = targets?.find((t) => t.type === 'page')
  if (!page) throw new Error(`Chrome didn't open a page on port ${port}`)
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('close', () => reject(new Error('Chrome closed the connection')), { once: true })
  })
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
  // Chrome gone: what's waiting for an answer fails, rather than hang
  ws.addEventListener('close', () => { pending.forEach(({ reject }) => reject(new Error('Chrome closed the connection'))); pending.clear() })
  const send = (method, params = {}) => new Promise((resolve, reject) => { if (ws.readyState !== WebSocket.OPEN) return reject(new Error('Chrome closed the connection')); const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params })) })
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  if (scheme) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  return { send, evaluate, on: (f) => listeners.push(f), close: async () => { ws.close(); await reap() } }
}
