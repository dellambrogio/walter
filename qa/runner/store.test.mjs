import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { isFlaky, isRunId, openStore, parseReport, readCases, standing } from './store.mjs'

const dir = mkdtempSync(join(tmpdir(), 'walter-qa-test-'))
after(() => rmSync(dir, { recursive: true }))
const run = (verdict, hash = 'a', at = '2026-12-01T00:00:00.000Z') => ({ verdict, hash, at })
const REPORT = `# QA run 2026-12-09T07-23-27 (desktop, mobile, agy/low, "SF")

1 pass, 1 fail

Not run (out of quota): SF-03 [desktop], SF-04 [mobile]

| Verdict | Target | Case | Note | Time |
| --- | --- | --- | --- | --- |
| PASS | desktop | SF-01 Opens |  | 30s |
| FAIL | mobile | SF-02 Finds | a \\| b | 64s |

## SF-01 Opens [desktop]: PASS

## Steps
fine
PASS

## SF-02 Finds [mobile]: FAIL: a | b

no
`

describe('the cases', () => {
  it('are read from testcases/, each id once', () => {
    const ids = readCases().map((c) => c.id)
    assert.ok(ids.length > 200)
    assert.equal(new Set(ids).size, ids.length)
  })
})

describe('where a case stands', () => {
  const c = { hash: 'a' }
  it('new, changed, or its last verdict', () => {
    assert.equal(standing(c).state, 'new')
    assert.equal(standing(c, [run('PASS', 'b')]).state, 'changed')
    assert.equal(standing(c, [run('FAIL'), run('PASS')]).state, 'pass')
  })
  it('failing: since the first failure after a pass, and whether it passed before', () => {
    const s = standing(c, [run('PASS'), run('ERROR'), run('FAIL', 'a', '2026-12-02T00:00:00.000Z'), run('SKIP'), run('FAIL')])
    assert.deepEqual([s.state, s.since, s.passedBefore], ['fail', '2026-12-02T00:00:00.000Z', true])
    assert.equal(standing(c, [run('FAIL')]).passedBefore, false)
  })
  it('unsteady: back and forth with the same text only', () => {
    assert.equal(isFlaky([run('PASS'), run('FAIL'), run('PASS')]), true)
    assert.equal(isFlaky([run('PASS'), run('FAIL'), run('PASS', 'b')]), false)
  })
})

describe('the runs', () => {
  it('reads a report.md', () => {
    const r = parseReport(REPORT)
    assert.deepEqual([r.agent, r.name], ['agy/low', 'SF'])
    assert.deepEqual(r.results.map((x) => [x.id, x.target, x.verdict, x.note, x.seconds]), [['SF-01', 'desktop', 'PASS', '', 30], ['SF-02', 'mobile', 'FAIL', 'a | b', 64]])
    assert.equal(r.results[0].text, '## Steps\nfine\nPASS')
    assert.deepEqual(r.notRun, [{ id: 'SF-03', target: 'desktop' }, { id: 'SF-04', target: 'mobile' }])
  })
  it('keeps two cases that had the same id', () => {
    const twice = REPORT.replaceAll('SF-02 Finds [mobile]', 'SF-01 Finds [desktop]').replace('| mobile | SF-02', '| desktop | SF-01')
    assert.deepEqual(parseReport(twice).results.map((r) => [r.title, r.text]), [['Opens', '## Steps\nfine\nPASS'], ['Finds', 'no']])
  })
  it('only takes a run folder’s name', () => {
    assert.ok(isRunId('2026-12-09T07-23-27-desktop'))
    for (const id of ['phone-backup-2026-12-23', '../2026-12-09T07-23-27-desktop', '2026-12-09T07-23-27-desktop/..', '']) assert.equal(isRunId(id), false)
  })
})

describe('the database', () => {
  const OLD = '2026-12-09T07-23-27-all'
  const folder = (id, text) => {
    mkdirSync(join(dir, id), { recursive: true })
    writeFileSync(join(dir, id, 'report.md'), text)
  }
  it('is made from history.json and the reports, each result once', () => {
    folder(OLD, REPORT)
    mkdirSync(join(dir, 'phone-backup'))
    const past = [
      { at: '2026-12-08T00:00:00.000Z', verdict: 'PASS', seconds: 64, hash: 'a' },
      { at: '2026-12-09T07:30:00.000Z', verdict: 'FAIL', note: 'a | b', seconds: 64, hash: 'a' },
      { at: '2026-12-09T08:00:00.000Z', verdict: 'ERROR', note: 'Individual quota reached', seconds: 1, hash: 'a' },
    ]
    writeFileSync(join(dir, 'history.json'), JSON.stringify({ 'SF-02 mobile': past }))
    openStore(dir).close()
    const store = openStore(dir) // again: nothing twice
    assert.deepEqual(store.runs().map((r) => [r.id, r.state, r.byRunner, r.results.length, r.waiting.length]), [[OLD, 'done', false, 2, 2]])
    assert.deepEqual(store.caseResults('SF-02', 'mobile').map((r) => [r.verdict, r.run, r.text]), [['FAIL', OLD, 'no'], ['PASS', null, '']])
    assert.deepEqual(Object.keys(store.history()), ['SF-02 mobile']) // SF-01 has no hash: shown, not counted
    store.close()
    assert.ok(existsSync(join(dir, 'history.json')) && existsSync(join(dir, OLD, 'report.md')))
  })
  it('reads a report by hand, and again when it changes', () => {
    const store = openStore(dir)
    folder('2026-12-10T08-00-00-all', REPORT)
    store.sync()
    folder('2026-12-10T08-00-00-all', REPORT.replaceAll('SF-02 Finds', 'SF-02 Finds it'))
    store.sync()
    assert.deepEqual(store.run('2026-12-10T08-00-00-all').results.map((r) => r.title), ['Opens', 'Finds it'])
    store.close()
  })
  it('follows a run: waiting, working, done', () => {
    const store = openStore(dir)
    const id = '2026-12-24T08-00-00-desktop'
    const job = { id: 'SF-01', title: 'Opens', target: 'desktop' }
    store.startRun(id, { target: 'desktop', agent: 'claude', name: '' }, [job, { ...job, id: 'SF-02' }])
    store.startCase(id, 0)
    const now = () => { const r = store.run(id); return [r.state, r.results.length, r.running.length, r.waiting.length] }
    assert.deepEqual(now(), ['running', 0, 1, 1])
    store.endCase(id, 0, { ...job, verdict: 'PASS', note: '', seconds: 5, hash: 'a', text: 'PASS', tokens: 900, cached: 800, cost: 0.01 })
    store.startCase(id, 1)
    store.endCase(id, 1, { ...job, id: 'SF-02', verdict: 'QUOTA', note: 'out', seconds: 5, hash: 'a', text: '' })
    folder(id, REPORT) // its own report isn't read back
    store.sync()
    store.endRun(id, 'out')
    assert.deepEqual(now(), ['done', 2, 0, 0])
    assert.deepEqual(store.history()['SF-01 desktop'].map((r) => [r.tokens, r.cached, r.cost]), [[900, 800, 0.01]])
    assert.equal(store.history()['SF-02 desktop'], undefined) // out of quota says nothing of the case
    store.close()
  })
})
