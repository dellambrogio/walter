import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { JOURNEYS } from './journeys.mjs'
import { change, median, METRICS, previousOf, SCENARIOS, show } from './metrics.mjs'
import { openStore, runId } from './store.mjs'

const root = mkdtempSync(join(tmpdir(), 'walter-perf-test-'))
after(() => rmSync(root, { recursive: true }))
const metric = (key) => METRICS.find((m) => m.key === key)
const RUN = { target: 'local', platform: 'desktop', url: 'http://localhost/', gpu: 'A', commit: 'abc', dirty: false, repeats: 3, planned: ['one'], at: '2026-12-20T10:00:00.000Z' }

it('has the steps of every scenario that goes through the page', () => {
  for (const { journey } of Object.values(SCENARIOS)) if (journey) assert.ok(JOURNEYS[journey], journey)
})

describe('comparing', () => {
  it('takes the middle value, missing ones aside', () => {
    assert.equal(median([3, null, 1, 2]), 2)
    assert.equal(median([4, 1]), 1)
    assert.equal(median([null]), null)
  })
  it('tells better from worse, and leaves out noise', () => {
    assert.deepEqual(change(metric('heapMB'), 100, 120), { by: 20, percent: 20, better: false })
    assert.equal(change(metric('fps'), 40, 60).better, true)
    assert.equal(change(metric('heapMB'), 100, 104), null)
    assert.equal(change(metric('lcpMs'), 100, 140), null) // under 0.05 s
    assert.equal(change(metric('heapMB'), null, 104), null)
    assert.equal(change(metric('longFrames'), 0, 3).percent, null)
  })
  it('shows a value in its unit', () => assert.equal(show(metric('quietMs'), 2535), '2.54'))
  it('compares with the last finished run of the same kind that measured as much', () => {
    const r = (id, over) => ({ id, state: 'done', target: 'local', platform: 'desktop', gpu: 'A', scenarios: { one: {} }, ...over })
    const good = r('2')
    const part = r('0', { scenarios: { one: {}, two: {} } })
    assert.equal(previousOf(r('8', { scenarios: { one: {}, two: {}, three: {} } }), [part, good]), part)
    const runs = [r('9'), r('7', { state: 'interrupted' }), r('6', { platform: 'mobile' }), r('5', { gpu: 'B' }), r('4', { scenarios: {} }), good, r('1')]
    assert.equal(previousOf(r('8'), runs), good)
    assert.equal(previousOf(r('1'), runs), null)
  })
})

describe('the database', () => {
  it('keeps every sample, and their medians', () => {
    const store = openStore(join(root, 'new'))
    const id = runId(RUN.at, 'local', 'desktop')
    assert.equal(id, '2026-12-20T10-00-00-local-desktop')
    store.startRun({ ...RUN, id }, [{ file: 'a.js', kB: 10, gzipKB: 3 }, { file: 'b.js', kB: 20, gzipKB: 6 }])
    ;[50, 60, 40].forEach((fps, i) => store.addSample(id, 'one', i + 1, { fps, appKB: 5 }))
    assert.equal(store.runs()[0].state, 'running')
    store.endRun(id)
    const [r] = store.runs()
    assert.equal(r.state, 'done')
    assert.equal(r.scenarios.one.fps, 50)
    assert.equal(r.scenarios.one.lcpMs, null)
    assert.equal(r.samples.one.length, 3)
    assert.equal(r.gzipKB, 9)
    store.close()
  })
  it('takes in history.json once', () => {
    const dir = join(root, 'old')
    mkdirSync(dir)
    const { repeats, planned, ...old } = RUN
    writeFileSync(join(dir, 'history.json'), JSON.stringify([{ ...old, runs: 3, bundle: null, scenarios: { one: { fps: 60, kB: { app: 1, data: 2, map: 3 } } } }]))
    openStore(dir).close()
    const store = openStore(dir)
    const runs = store.runs()
    assert.equal(runs.length, 1)
    assert.equal(runs[0].medianOnly, true)
    assert.equal(runs[0].scenarios.one.mapKB, 3)
    assert.equal(runs[0].gzipKB, null)
    store.close()
  })
})
