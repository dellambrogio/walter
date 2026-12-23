// What the QA tools share: the test cases (testcases/*.md) and the results, in a SQLite database, .test-runs/qa.db.
// run.mjs writes them as it goes, ../ui/server.mjs shows them.

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { isQuotaError } from './verdict.mjs'

export const QA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..')
export const ROOT = join(QA_DIR, '..')
export const CASES_DIR = join(QA_DIR, 'testcases')
export const RUNS_DIR = join(ROOT, '.test-runs')

/** The cases: each `### ID Title` of a file, with the file's title (area) and own intro (e.g. "Run on Android…") */
export function readCases(dir = CASES_DIR) {
  const cases = []
  for (const file of readdirSync(dir).filter((f) => /^\d\d-.*\.md$/.test(f)).sort()) {
    const text = readFileSync(join(dir, file), 'utf8')
    const [head, ...parts] = text.split(/^### /m)
    const area = head.match(/^# (?:\d+ )?(.*)$/m)?.[1].trim() ?? file
    const intro = head.replace(/^# .*\n/, '').trim()
    for (const part of parts) {
      const [titleLine, ...body] = part.split('\n')
      const [id, ...title] = titleLine.trim().split(' ')
      const c = { file, area, id, title: title.join(' '), intro, body: body.join('\n').trim(), phoneOnly: file.startsWith('08-') }
      // the hash tells an edited case from its last run's: changing what goes in it makes every case "changed"
      c.hash = createHash('sha1').update(`${c.title}\n${c.intro}\n${c.body}`).digest('hex').slice(0, 12)
      cases.push(c)
    }
  }
  return cases
}

/** The targets a case runs on */
export const targetsOf = (c) => (c.phoneOnly ? ['mobile'] : ['desktop', 'mobile'])

export const key = (c, t) => `${c.id} ${t}`

export const isRegression = (v) => v === 'FAIL' || v === 'ERROR'

/** Where a case stands on a target: fail, error, new, changed, skip or pass, and since when it fails */
export function standing(c, runs = []) {
  const last = runs.at(-1)
  if (!last) return { state: 'new' }
  if (isRegression(last.verdict)) {
    // since the first such verdict after the last PASS: an agent's ERROR or SKIP in between says nothing of the app.
    // Passed before: something broke; never passed: it may be the case itself
    const passed = runs.findLastIndex((r) => r.verdict === 'PASS')
    const first = runs.slice(passed + 1).find((r) => r.verdict === last.verdict)
    return { state: last.verdict.toLowerCase(), since: first.at, passedBefore: passed >= 0, edited: last.hash !== c.hash }
  }
  if (last.hash !== c.hash) return { state: 'changed' }
  return { state: last.verdict.toLowerCase() }
}

/** Goes back and forth: at least two changes between pass and fail with the case's text the same */
export function isFlaky(runs = []) {
  const told = runs.filter((r) => r.verdict === 'PASS' || r.verdict === 'FAIL')
  let flips = 0
  for (let i = 1; i < told.length; i++) if (told[i].hash === told[i - 1].hash && told[i].verdict !== told[i - 1].verdict) flips++
  return flips >= 2
}

// A run's folder, .test-runs/<time>-<target>/. The runs from before the database, and those by hand, have only their
// report.md: it's read as well as it can be.

const RUN_ID = /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-(desktop|mobile|all)$/
export const isRunId = (id) => RUN_ID.test(id)
/** "2026-12-09T08-30-00-desktop" → its ISO time (the folder's is UTC) */
const startOf = (id) => id.slice(0, 19).replace(/T(\d\d)-(\d\d)-(\d\d)$/, 'T$1:$2:$3.000Z')

/** A report.md → { title, agent, results, notRun } ; results is empty when it's in a form of its own */
export function parseReport(text) {
  const title = text.match(/^# (.*)$/m)?.[1] ?? ''
  const inside = title.match(/\((.*)\)\s*$/)?.[1] ?? ''
  const name = inside.match(/, "(.*)"$/)?.[1] ?? ''
  const agent = inside.replace(/, "(.*)"$/, '').replace(/^((desktop|mobile),? ?)+/, '')
  const results = new Map()
  for (const line of text.split('\n')) {
    const m = line.match(/^\| (PASS|FAIL|SKIP|ERROR|QUOTA|STOPPED) \| (desktop|mobile) \| ([A-Z]{2}-\d+) (.*)$/)
    if (!m) continue
    const [caseTitle, note = '', time = ''] = m[4].replace(/\s*\|\s*$/, '').split(/(?<!\\)\|/).map((x) => x.trim().replace(/\\\|/g, '|'))
    results.set(`${m[3]} ${caseTitle} ${m[2]}`, { id: m[3], title: caseTitle, target: m[2], verdict: m[1], note, seconds: parseInt(time) || 0, text: '' })
  }
  const parts = text.split(/^(## [A-Z]{2}-\d+ .*\[(?:desktop|mobile)\]: (?:PASS|FAIL|SKIP|ERROR|QUOTA|STOPPED).*)$/m)
  for (let i = 1; i < parts.length; i += 2) {
    const [, name, target] = parts[i].match(/^## (.*?) \[(desktop|mobile)\]: /)
    const r = results.get(`${name} ${target}`)
    if (r) r.text = parts[i + 1].trim()
  }
  const notRun = [...(text.match(/^Not run \(.*?\): (.*)$/m)?.[1] ?? '').matchAll(/([A-Z]{2}-\d+) \[(desktop|mobile)\]/g)].map((m) => ({ id: m[1], target: m[2] }))
  return { title, name, agent, results: [...results.values()], notRun }
}

const alive = (pid) => {
  try {
    process.kill(pid, 0)
    return true
  } catch (e) {
    return e.code === 'EPERM'
  }
}

// The database, .test-runs/qa.db. A result with a `hash` (the case's text then) comes from the runner and says where
// the case stands; one without is only a report's (by hand, or its history is lost) and shows, but doesn't count.
// `queue` is what a run still has to do: `since` set, its agent is working now.
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS runs (
    id TEXT PRIMARY KEY, target TEXT NOT NULL, agent TEXT NOT NULL DEFAULT '', name TEXT NOT NULL DEFAULT '',
    title TEXT, started TEXT NOT NULL, finished TEXT, budget INTEGER, stopped TEXT, pid INTEGER,
    report TEXT, report_stamp TEXT
  ) STRICT;
  CREATE TABLE IF NOT EXISTS results (
    id INTEGER PRIMARY KEY, run_id TEXT REFERENCES runs (id), case_id TEXT NOT NULL, target TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '', verdict TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', seconds INTEGER NOT NULL DEFAULT 0,
    at TEXT NOT NULL, hash TEXT, account TEXT NOT NULL DEFAULT '', tokens INTEGER, cached INTEGER, cost REAL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS results_case ON results (case_id, target, at);
  CREATE INDEX IF NOT EXISTS results_run ON results (run_id);
  CREATE TABLE IF NOT EXISTS queue (
    run_id TEXT NOT NULL REFERENCES runs (id), position INTEGER NOT NULL, case_id TEXT NOT NULL, title TEXT NOT NULL DEFAULT '',
    target TEXT NOT NULL, since TEXT, PRIMARY KEY (run_id, position)
  ) STRICT;
`
const KEEP = 20 // a case's last runs that say where it stands

/** Opens the database, made on first use from history.json and the reports (which stay as they are) */
export function openStore(runsDir = RUNS_DIR) {
  mkdirSync(runsDir, { recursive: true })
  const db = new DatabaseSync(join(runsDir, 'qa.db'), { timeout: 10000 }) // runs side by side write in turn
  db.exec('PRAGMA journal_mode = WAL')
  const all = (sql, ...args) => db.prepare(sql).all(...args).map((r) => ({ ...r }))
  const run = (sql, ...args) => db.prepare(sql).run(...args)
  const together = (work) => {
    db.exec('BEGIN IMMEDIATE')
    try {
      const value = work()
      db.exec('COMMIT')
      return value
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  const addResult = (runId, r) =>
    run('INSERT INTO results (run_id, case_id, target, title, verdict, note, seconds, at, hash, account, tokens, cached, cost) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      runId ?? null, r.id, r.target, r.title ?? '', r.verdict, r.note ?? '', r.seconds ?? 0, r.at, r.hash ?? null, (r.text ?? '').trim(), r.tokens ?? null, r.cached ?? null, r.cost ?? null)
  const addQueue = (runId, jobs) => jobs.forEach((j, i) => run('INSERT INTO queue (run_id, position, case_id, title, target) VALUES (?, ?, ?, ?, ?)', runId, i, j.id, j.title ?? '', j.target))

  /** The run folders the runner didn't write here (older, by hand), read from their report.md, again when it changes */
  function readReports(history = {}) {
    const known = new Map(all('SELECT id, report_stamp FROM runs').map((r) => [r.id, r.report_stamp]))
    const told = [] // every report's results, oldest first
    for (const id of readdirSync(runsDir).filter(isRunId).sort()) {
      const file = join(runsDir, id, 'report.md')
      if ((known.has(id) && known.get(id) === null) || !existsSync(file)) continue // null: the runner's own
      const { mtimeMs, size } = statSync(file)
      const stamp = `${mtimeMs} ${size}`
      if (known.get(id) === stamp) continue
      const text = readFileSync(file, 'utf8')
      const { title, name, agent, results, notRun } = parseReport(text)
      const started = startOf(id)
      run(`INSERT INTO runs (id, target, agent, name, title, started, finished, report, report_stamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (id) DO UPDATE SET agent = excluded.agent, name = excluded.name, title = excluded.title, report = excluded.report, report_stamp = excluded.report_stamp`,
        id, id.slice(20), agent, name, title, started, started, results.length ? null : text, stamp)
      run('DELETE FROM queue WHERE run_id = ?', id)
      addQueue(id, notRun)
      run('DELETE FROM results WHERE run_id = ? AND hash IS NULL', id)
      const counted = new Set(all('SELECT case_id, target, title FROM results WHERE run_id = ?', id).map((r) => `${r.case_id} ${r.target} ${r.title}`))
      told.push(...results.filter((r) => !counted.has(`${r.id} ${r.target} ${r.title}`)).map((r) => ({ ...r, run: id, at: started })))
    }
    // history.json has no run: the newest one begun before it with the same verdict and time taken is its own
    const used = new Set()
    for (const [k, past] of Object.entries(history)) {
      const [id, target] = k.split(' ')
      for (const h of past) {
        const r = told.findLast((x) => !used.has(x) && x.id === id && x.target === target && x.at <= h.at && x.verdict === h.verdict && x.seconds === h.seconds)
        if (r) used.add(r)
        addResult(r?.run, { ...h, id, target, title: r?.title, text: r?.text })
      }
    }
    for (const r of told) if (!used.has(r)) addResult(r.run, r)
  }

  /** What's new in the folders; on a new database also history.json, once */
  function sync() {
    together(() => {
      const fresh = db.prepare('PRAGMA user_version').get().user_version === 0
      let history = {}
      if (fresh) {
        db.exec(SCHEMA)
        const file = join(runsDir, 'history.json')
        if (existsSync(file)) history = JSON.parse(readFileSync(file, 'utf8'))
        for (const k in history) history[k] = history[k].filter((r) => !(r.verdict === 'ERROR' && isQuotaError(r.note)))
      }
      readReports(history)
      if (fresh) db.exec('PRAGMA user_version = 1')
    })
  }
  sync()

  const result = ({ case_id, account, run_id, ...r }) => ({ ...r, id: case_id, run: run_id, ...(account === undefined ? {} : { text: account }) })
  const COLUMNS = 'run_id, case_id, target, title, verdict, note, seconds, at, hash, tokens, cached, cost'

  const withRest = (r, results, queue) => {
    const { pid, report_stamp, started, ...rest } = r
    const jobs = queue.map(({ case_id, title, target, since }) => ({ id: case_id, title, target, since }))
    return {
      ...rest,
      at: started,
      byRunner: report_stamp === null,
      state: r.finished ? 'done' : alive(pid) ? 'running' : 'interrupted',
      results: results.map(result),
      running: jobs.filter((j) => j.since),
      waiting: jobs.filter((j) => !j.since),
    }
  }

  return {
    sync,
    close: () => db.close(),

    /** { "SF-01 desktop": its last results that count, newest last } */
    history() {
      const by = {}
      for (const r of all(`SELECT ${COLUMNS} FROM results WHERE hash IS NOT NULL AND verdict IN ('PASS', 'FAIL', 'SKIP', 'ERROR') ORDER BY at, id`)) (by[`${r.case_id} ${r.target}`] ??= []).push(result(r))
      for (const k in by) by[k] = by[k].slice(-KEEP)
      return by
    },

    /** Every run, newest first, without the agents' accounts */
    runs() {
      const group = (rows) => rows.reduce((m, r) => m.set(r.run_id, [...(m.get(r.run_id) ?? []), r]), new Map())
      const results = group(all(`SELECT ${COLUMNS} FROM results WHERE run_id IS NOT NULL`))
      const queue = group(all('SELECT * FROM queue ORDER BY position'))
      return all('SELECT * FROM runs ORDER BY id DESC').map((r) => withRest(r, results.get(r.id) ?? [], queue.get(r.id) ?? []))
    },

    /** A run whole, with the pictures in its folder; null if there's none */
    run(id) {
      const [r] = all('SELECT * FROM runs WHERE id = ?', id)
      if (!r) return null
      const dir = join(runsDir, id)
      const images = existsSync(dir) ? readdirSync(dir).filter((f) => /^[\w.-]+\.(png|jpe?g|webp)$/i.test(f)).sort() : []
      return { ...withRest(r, all(`SELECT ${COLUMNS}, account FROM results WHERE run_id = ? ORDER BY at, id`, id), all('SELECT * FROM queue WHERE run_id = ? ORDER BY position', id)), images }
    },

    /** All of a case's results on a target, newest first, with the agents' accounts */
    caseResults: (id, target) =>
      all(`SELECT r.*, runs.agent FROM results r LEFT JOIN runs ON runs.id = r.run_id WHERE case_id = ? AND r.target = ? ORDER BY r.at DESC, r.id DESC`, id, target).map(result),

    // What the runner writes, as it goes: a run stopped halfway keeps what it did
    startRun: (id, { target, agent, name, budget }, jobs) =>
      together(() => {
        run('INSERT INTO runs (id, target, agent, name, started, budget, pid) VALUES (?, ?, ?, ?, ?, ?, ?)', id, target, agent, name, new Date().toISOString(), budget ?? null, process.pid)
        addQueue(id, jobs)
      }),
    startCase: (runId, position) => run('UPDATE queue SET since = ? WHERE run_id = ? AND position = ?', new Date().toISOString(), runId, position),
    endCase: (runId, position, r) =>
      together(() => {
        run('DELETE FROM queue WHERE run_id = ? AND position = ?', runId, position)
        addResult(runId, { ...r, at: new Date().toISOString() })
      }),
    endRun: (id, stopped) => run('UPDATE runs SET finished = ?, stopped = ? WHERE id = ?', new Date().toISOString(), stopped ?? null, id),
  }
}
