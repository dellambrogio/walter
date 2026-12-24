// The performance results, in a SQLite database, perf/.runs/perf.db. run.mjs writes them as it goes, ../ui/server.mjs
// shows them. A run's folder, perf/.runs/<time>-<target>-<platform>/, has its report.md and its traces (--trace).

import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { median, METRICS } from './metrics.mjs'

export const PERF_DIR = join(dirname(fileURLToPath(import.meta.url)), '..')
export const RUNS_DIR = join(PERF_DIR, '.runs')

export const runId = (at, target, platform) => `${at.slice(0, 19).replaceAll(':', '-')}-${target}-${platform}`

const KEYS = METRICS.map((m) => m.key)
const column = (key) => key.replace(/[A-Z]+[a-z]*$/, (s) => `_${s.toLowerCase()}`) // quietMs → quiet_ms

// `samples` has every measurement, not only the medians, to tell a change from noise. `repeat` is NULL for a run from
// before the database: its history.json kept the median only. `planned`: the run's scenarios, a JSON array.
const SCHEMA = `
  CREATE TABLE runs (
    id TEXT PRIMARY KEY, target TEXT NOT NULL, platform TEXT NOT NULL, url TEXT NOT NULL, gpu TEXT NOT NULL,
    commit_id TEXT NOT NULL, subject TEXT NOT NULL DEFAULT '', dirty INTEGER NOT NULL, repeats INTEGER NOT NULL,
    planned TEXT NOT NULL, started TEXT NOT NULL, finished TEXT, error TEXT, pid INTEGER
  ) STRICT;
  CREATE TABLE samples (
    id INTEGER PRIMARY KEY, run_id TEXT NOT NULL REFERENCES runs (id), scenario TEXT NOT NULL, repeat INTEGER,
    ${KEYS.map((k) => `${column(k)} REAL`).join(', ')}
  ) STRICT;
  CREATE INDEX samples_run ON samples (run_id);
  CREATE TABLE bundle_files (
    run_id TEXT NOT NULL REFERENCES runs (id), file TEXT NOT NULL, kb REAL NOT NULL, gzip_kb REAL NOT NULL,
    PRIMARY KEY (run_id, file)
  ) STRICT;
`

const alive = (pid) => {
  try {
    process.kill(pid, 0)
    return true
  } catch (e) {
    return e.code === 'EPERM'
  }
}

/** Opens the database, made on first use from history.json (which stays as it is) */
export function openStore(runsDir = RUNS_DIR) {
  mkdirSync(runsDir, { recursive: true })
  const db = new DatabaseSync(join(runsDir, 'perf.db'), { timeout: 10000 })
  db.exec('PRAGMA journal_mode = WAL')
  const all = (sql, ...args) => db.prepare(sql).all(...args)
  const run = (sql, ...args) => db.prepare(sql).run(...args)
  const together = (work) => {
    db.exec('BEGIN IMMEDIATE')
    try {
      work()
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }

  const addRun = (r, bundle) => {
    run('INSERT INTO runs (id, target, platform, url, gpu, commit_id, subject, dirty, repeats, planned, started, finished, pid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      r.id, r.target, r.platform, r.url, r.gpu, r.commit, r.subject ?? '', r.dirty ? 1 : 0, r.repeats, JSON.stringify(r.planned), r.at, r.finished ?? null, r.pid ?? null)
    for (const f of bundle ?? []) run('INSERT INTO bundle_files (run_id, file, kb, gzip_kb) VALUES (?, ?, ?, ?)', r.id, f.file, f.kB, f.gzipKB)
  }
  const addSample = (id, scenario, repeat, s) =>
    run(`INSERT INTO samples (run_id, scenario, repeat, ${KEYS.map(column).join(', ')}) VALUES (?, ?, ?, ${KEYS.map(() => '?').join(', ')})`, id, scenario, repeat, ...KEYS.map((k) => s[k] ?? null))

  together(() => {
    if (db.prepare('PRAGMA user_version').get().user_version !== 0) return
    db.exec(SCHEMA)
    const file = join(runsDir, 'history.json')
    for (const h of existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []) {
      const id = runId(h.at, h.target, h.platform)
      addRun({ ...h, id, repeats: h.runs, planned: Object.keys(h.scenarios), finished: h.at }, h.bundle)
      for (const [name, { kB, ...s }] of Object.entries(h.scenarios)) addSample(id, name, null, { ...s, appKB: kB?.app, dataKB: kB?.data, mapKB: kB?.map })
    }
    db.exec('PRAGMA user_version = 1')
  })
  // a number added to METRICS since: the runs before it haven't got it
  together(() => {
    const have = new Set(all('PRAGMA table_info(samples)').map((c) => c.name))
    for (const c of KEYS.map(column)) if (!have.has(c)) db.exec(`ALTER TABLE samples ADD COLUMN ${c} REAL`)
  })

  return {
    close: () => db.close(),

    /** Every run, newest first: `scenarios` has each one's medians, `samples` every measurement */
    runs() {
      const group = (rows) => Map.groupBy(rows, (r) => r.run_id)
      const samples = group(all('SELECT * FROM samples ORDER BY id'))
      const files = group(all('SELECT * FROM bundle_files ORDER BY kb DESC'))
      return all('SELECT * FROM runs ORDER BY id DESC').map((r) => {
        const by = Map.groupBy(samples.get(r.id) ?? [], (s) => s.scenario)
        const told = Object.fromEntries([...by].map(([name, rows]) => [name, rows.map((s) => Object.fromEntries(KEYS.map((k) => [k, s[column(k)]])))]))
        const bundle = files.get(r.id)?.map((f) => ({ file: f.file, kB: f.kb, gzipKB: f.gzip_kb })) ?? null
        const dir = join(runsDir, r.id)
        return {
          id: r.id, target: r.target, platform: r.platform, url: r.url, gpu: r.gpu, commit: r.commit_id, subject: r.subject, dirty: r.dirty === 1,
          repeats: r.repeats, planned: JSON.parse(r.planned), at: r.started, finished: r.finished, error: r.error,
          state: r.error ? 'failed' : r.finished ? 'done' : alive(r.pid) ? 'running' : 'interrupted',
          medianOnly: samples.get(r.id)?.some((s) => s.repeat === null) ?? false,
          samples: told,
          scenarios: Object.fromEntries(Object.entries(told).map(([name, rows]) => [name, Object.fromEntries(KEYS.map((k) => [k, median(rows.map((s) => s[k]))]))])),
          bundle,
          gzipKB: bundle && bundle.reduce((n, f) => n + f.gzipKB, 0),
          traces: existsSync(dir) ? readdirSync(dir).filter((f) => /^[\w-]+\.trace\.json\.gz$/.test(f)).sort() : [],
        }
      })
    },

    // What the runner writes, as it goes: a run stopped halfway keeps what it measured
    startRun: (r, bundle) => together(() => addRun({ ...r, pid: process.pid }, bundle)),
    addSample,
    endRun: (id, error) => run('UPDATE runs SET finished = ?, error = ? WHERE id = ?', new Date().toISOString(), error ?? null, id),
  }
}
