// Chrome and its profile go away with the script that launched them, however it ends (needs google-chrome).
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { sleep } from './cdp.mjs'

const skip = spawnSync('google-chrome', ['--version']).status !== 0 && 'no google-chrome'
const running = (dir) => spawnSync('pgrep', ['-f', `user-data-dir=${dir}/`]).status === 0

describe('Chrome is cleaned up', { concurrency: true }, () => {
  for (const [i, [name, after, signal]] of [
    ['close()', 'await b.close()'],
    ['an uncaught error', "throw new Error('expected')"],
    ['Ctrl-C', 'setInterval(() => {}, 1000)', 'SIGINT'],
    ['kill -9', 'setInterval(() => {}, 1000)', 'SIGKILL'],
  ].entries()) {
    test(`nothing left after ${name}`, { skip, timeout: 40_000 }, async () => {
      const dir = mkdtempSync(join(tmpdir(), 'walter-cdp-test-'))
      try {
        const code = `import { launch } from ${JSON.stringify(new URL('./cdp.mjs', import.meta.url).href)}
          const b = await launch({ width: 200, height: 200, port: ${9910 + i} }); console.log(await b.evaluate('1 + 1')); ${after}`
        const child = spawn(process.execPath, ['--input-type=module', '-e', code], { env: { ...process.env, TMPDIR: dir }, stdio: ['ignore', 'pipe', 'pipe'] })
        let err = ''
        child.stderr.on('data', (d) => { err += d })
        const exited = new Promise((r) => child.once('close', r))
        const out = await Promise.race([new Promise((r) => child.stdout.once('data', (d) => r(String(d).trim()))), exited])
        assert.equal(out, '2', err)
        if (signal) {
          assert.ok(running(dir))
          child.kill(signal)
        }
        await exited
        for (let n = 0; n < 80 && (running(dir) || readdirSync(dir).length); n++) await sleep(100)
        assert.equal(running(dir), false)
        assert.deepEqual(readdirSync(dir), [])
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    })
  }
})
