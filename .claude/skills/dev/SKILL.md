---
name: dev
description: Walter's development workflow: git (main and branches, commits), pushing with or without a deploy, deploying the data (a GitHub Release) and the app (GitHub Pages), the Deploy GitHub Action and the cron jobs that refresh the forecast, versions and release notes, and the TODO list (a private GitHub project). Use before committing, pushing, deploying, publishing data or changing .github/workflows/, before reading, adding or changing TODO items, and when asked how Walter gets to heywalter.ch or why the site did or didn't change.
---

# Development workflow

How a change gets from this machine to https://heywalter.ch/. The pieces: `justfile` (`just deploy`, `just
publish-data`), `.github/workflows/deploy.yml`, `data/release.txt`, `doc/CRON.md`, `doc/RELEASE_NOTES.md`.

```
this machine                            GitHub                                  browser
data scripts + PostGIS ─ publish-data ─► Release data-YYYYMMDD-HHMM ─┐
app/ ─────────────── push to main ─────► Deploy (deploy.yml) ◄────────┘ ──────► heywalter.ch (Pages)
                     cron-job.org, hourly ─┘  + the newest MeteoSwiss forecast
```

## The TODO list: a GitHub project

What there is to do is in the private GitHub project **Walter**, https://github.com/users/dellambrogio/projects/1
(number 1, owner `dellambrogio`), shared with Isabella (`flueler`). Its rules (status, priority, area, numbers, what
to do when an item is done) are in `.claude/CLAUDE.md`, "TODO and planning notes".

- **Read**: `gh project item-list 1 --owner dellambrogio --limit 200 --format json` (without `--limit` only 30 come).
- **Add**: `gh project item-create 1 --owner dellambrogio --title "C.9 …" --body "…"`, then set its Status, Priority
  and Area.
- **Set a field**: `gh project item-edit --project-id <PVT_…> --id <PVTI_…> --field-id <PVTSSF_…>
  --single-select-option-id <…>`; the ids from `gh project view 1` and `gh project field-list 1`, both with `--owner
  dellambrogio --format json`.
- **Change the text** of a draft: `gh project item-edit --id <DI_…> --title "…" --body "…"` (the draft's own id,
  `content.id` in the list).
- A "missing required scopes" error: the user runs `gh auth refresh -h github.com -s project`.

## Git: main and branches

- **`main` is what's live**: every push to it deploys (below). There is one long-lived branch, `main`; the history
  is linear (no merge commits).
- **Small changes go straight on `main`**, a commit each. A bigger piece of work may go on a branch, merged into
  `main` (fast-forward when it can) when it's done; `just deploy` does that merge.
- **After a deploy, delete the branches it brought into main**, local and on GitHub: only those fully merged
  (`git branch --merged main`), never `main` itself or one with commits main hasn't (`.claude/CLAUDE.md`).
- **Commits**: one per change, the message saying what it brings in words (what changed, where, its tests and
  test cases, "release note"); the identity `Michele Dell'Ambrogio <4686615+dellambrogio@users.noreply.github.com>`;
  **no AI attribution** (no `Co-Authored-By`, no "Generated with"). Never `--no-verify`, never force-push `main`.
- **Commit, push and deploy only when the user's message asks** for it (a fix request isn't one).
- "**push**" means: commit, bring the branch into `main`, `git pull --rebase origin main`, `git push origin main`
  (the user's `github` skill).

## Pushing: with or without a deploy

| The user says | Do |
| --- | --- |
| "push", "deploy" | commit; `just deploy`, or push `main` as it is: the push deploys |
| "push, no deploy" | commit with **`[skip ci]`** in the message, then push `main` |
| "deploy" with nothing new | `gh workflow run deploy.yml` (a run by hand always deploys) |

- **`just deploy`**: refuses with uncommitted changes; type-checks and builds the app first (`npx tsc -b`, `vite
  build`: fail here, not in the Action); merges the current branch into `main` (fast-forward from `origin/main`
  first); pushes; goes back to the branch; finds the run for that commit and follows it (`gh run watch`).
- **`[skip ci]` only skips that push's run.** The next run that deploys builds whatever `main` is then, so a skipped
  commit goes live with it: a push, a run by hand, or the **hourly forecast refresh** (within about 3 hours, when
  MeteoSwiss has a newer run; below). "No deploy" means "not now", not "never": a change that must not go live
  stays off `main` (a branch).
- A commit that only touches what the site doesn't show (`.claude/`, `testcases/`, `doc/`, `data/` scripts) gets
  `[skip ci]` too: a deploy would change nothing.

## Two deployments: the data and the app

### The data (`just publish-data`)

The static data bundle (`data/processed/static/`: stages, trails, lifts, webcams, places… made locally from PostGIS)
isn't in git. It goes to a **GitHub Release**:

1. `just export-static` (the bundle from the build database; `--personal` never goes on the site).
2. `just publish-data`: refuses without `stages.json` or with a `personal/` folder; tars the bundle as
   `walter-data.tar.gz` into a new Release `data-YYYYMMDD-HHMM`; writes that tag in **`data/release.txt`**.
3. **Commit `data/release.txt` and push** (a deploy): the site uses the new data only then. Until it's pushed, the
   Release is there but unused.

- Going back to older data: put its tag in `data/release.txt` and deploy.
- `just publish-data` publishes on GitHub (a Release is public): only when the user asks for it.

### The app (a deploy)

The **Deploy** workflow builds and publishes the whole site each time:

1. `npm ci`, `npm test`, `npm run build` in `app/` (the secrets `OJP_API_KEY`, `MAPILLARY_TOKEN` passed to the build).
2. The Release named in `data/release.txt` unpacked into `app/dist/data/` (fails if the file is missing).
3. The **forecast made afresh**: `data/weather/fog.py`, `snow.py`, `wind.py`, `clouds.py` on MeteoSwiss's newest
   ICON-CH1 run (ICON-CH2 for days 3-5), the models' grids cached between runs. A script that fails leaves the
   Release's copy (fog, snow) or none (wind, clouds) and only warns.
4. **No personal data**: the build fails if `app/dist/data/personal` exists.
5. Uploaded to GitHub Pages and deployed (`concurrency: pages`: one at a time, none cancelled).

So **every deploy is app + data + forecast together**; there's no deploying one without the others.

## The GitHub Action and the cron jobs

`deploy.yml` runs on:

| Trigger | Deploys |
| --- | --- |
| **push to `main`** (without `[skip ci]`) | always |
| **by hand**, `gh workflow run deploy.yml` | always |
| **by hand with `only_if_newer`** (what cron-job.org sends, hourly at :37) | only when MeteoSwiss has a newer fog, snow, wind or clouds run than the site's |
| **`schedule` `37 * * * *`** (GitHub's own, a fallback) | the same, only if newer |
| **`schedule` `41 4 1 * *`** (monthly) | nothing: the keepalive |

- **The `fresh` job** (seconds) asks MeteoSwiss's catalogue for each model's newest run and compares it with the
  site's `data/<kind>/index.json`; on any doubt it says "newer", so the site is deployed. About one hour in three
  finds a newer run (ICON-CH1 runs every 3 h, online ~2 h later).
- **cron-job.org** (`doc/CRON.md`): GitHub drops most scheduled runs (Dec 2026: ~2 of 24 started), so an outside
  job, "Walter: hourly Deploy (only if newer forecast)", POSTs a `workflow_dispatch` with `only_if_newer` every hour
  at :37, Europe/Zurich. Its token is a fine-grained PAT with **Actions: Read and write** on this repository only,
  kept in `.secrets/github.token` (never committed). **It expires**: then the job gets 401 and the forecast stops
  refreshing; renew it as `doc/CRON.md` says.
- **The keepalive** re-enables the workflow monthly, as GitHub turns schedules off after 60 days without a commit.
- Checking: `gh run list --workflow deploy.yml` (the event says which trigger: `push`, `workflow_dispatch`,
  `schedule`), `gh run watch <id>`, `gh run view <id> --log-failed`; the cron-job.org dashboard for the job's calls
  (204 fine, 401 token expired, 403 no Actions write, 404 no access).
- **Secrets**: `OJP_API_KEY`, `MAPILLARY_TOKEN` in the repository's Actions secrets (`gh secret set`), then
  `gh workflow run deploy.yml` to rebuild with them (README, Configuration).
- **Locally nothing refreshes the forecast**: `just weather` (or `just dev`, which runs it when it's stale).

## Versions and release notes

- **Release notes**: add to the Unreleased section of `doc/RELEASE_NOTES.md` as you go, in words for the people
  using Walter (a TODO item done goes there; one with nothing for them to see just goes).
- **A version** (`version` in `app/package.json`, shown in About with the commit and build date) for a release worth
  noting, and always with a store migration (`app/src/storage/migrations/`, safe to run twice): bump it, give
  Unreleased that version and the date, commit "Version x.y.z".
- The data's Releases (`data-…`) are not app versions: they're named by date and only `data/release.txt` points at
  one.

## Never

- Deploy, publish data or push to `main` unless the user's current message asks for it.
- Push anything personal: `data/processed/personal/`, `.secrets/`, `.tmp/`, `.test-runs/` stay local (gitignored).
- Force-push `main`, skip hooks, or add AI attribution to a commit.
