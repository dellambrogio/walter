---
name: dev
description: 'Walter''s development workflow: git (main and branches, commits), pushing with or without a deploy, deploying the data (a GitHub Release) and the app (GitHub Pages), the Deploy GitHub Action and the cron jobs that refresh the forecast, versions and release notes. Use before committing, pushing, deploying, publishing data or changing .github/workflows/, and when asked how Walter gets to heywalter.ch or why the site did or didn''t change.'
---

# Development workflow

How a change gets from this machine to https://heywalter.ch/. The pieces: `justfile` (`just deploy`, `just
publish-data`), `.github/workflows/deploy.yml`, `data/release.txt`, `doc/cron-jobs.md`, `doc/release-notes.md`.

```
this machine                            GitHub                                  browser
data scripts + PostGIS ─ publish-data ─► Release data-YYYYMMDD-HHMM ─┐
app/ ─────────────── push to main ─────► Deploy (deploy.yml) ◄────────┘ ──────► heywalter.ch (Pages)
                     cron-job.org, 3-hourly ┘  + the newest MeteoSwiss forecast
```

## Git: main and branches

- **`main` is what's live**: every push to it deploys (below). There is one long-lived branch, `main`; the history
  is linear (no merge commits).
- **Small changes go straight on `main`**, a commit each. A bigger piece of work may go on a branch, merged into
  `main` (fast-forward when it can) when it's done; `just deploy` does that merge.
- **In Walter this skill wins over the user's `github` skill** where they differ: merged branches are deleted, and a
  branch that can't fast-forward is rebased on `main` before it's merged (also before `just deploy`, which would
  otherwise make a merge commit).
- **After a deploy, delete the branches it brought into main**, local and on GitHub: only those fully merged
  (`git branch --merged main`), never `main` itself or one with commits main hasn't.
- **Commits**: one per change, the message saying what it brings in words (what changed, where, its tests and
  test cases, "release note"); the identity is that of the person at this machine, from their git config (`git var
  GIT_AUTHOR_IDENT`), never someone else's, always with GitHub's noreply address, as the repository is public:
  `Isabella Flueler <47384284+flueler@users.noreply.github.com>` or
  `Michele Dell'Ambrogio <4686615+dellambrogio@users.noreply.github.com>`. If it's neither, ask before committing;
  **no AI attribution** (no `Co-Authored-By`, no "Generated with"). Never `--no-verify`, never force-push `main`.
- **Commit, push and deploy only when the user's message asks** for it (a fix request isn't one).
- "**push**" means: commit, bring the branch into `main`, `git pull --rebase origin main`, `git push origin main`
  (the user's `github` skill).

## Worktrees: more than one agent at a time

One agent, one folder. A piece of work beside another agent's goes in its own git worktree,
`.worktrees/<issue>/` (gitignored; e.g. `wal-106`), on its own branch; the main folder stays on `main`.

- **Start**: from the main folder, `git worktree add .worktrees/<issue> -b <issue> main`, then `just worktree-setup` in
  it. Not Claude Code's `EnterWorktree` with a name: it makes them in `.claude/worktrees/`.
- **Shared with the main folder** (links): `.venv`, `.secrets`, `.tmp`, `data/raw`, `qa/.runs`, `qa/BUGS.md`. If the branch
  changes `data/requirements.txt`, replace the `.venv` link with a venv of its own (`rm .venv && just venv`). Its own:
  `app/node_modules` and `data/processed` (a copy).
- **The app**: 5173 is the main folder's. Use another port, and give it to the QA runner, or it tests the other
  folder's app: `cd app && npx vite --port 5174 --strictPort`, then `QA_URL=http://localhost:5174/ just qa …`.
- **Finish**: commit, `git rebase main` in the worktree, then in the main folder `git merge --ff-only <branch>` (git
  refuses if that would overwrite uncommitted changes there: wait for the other agent to commit). `just deploy` works
  only from the main folder: `main` can't be checked out twice.
- **Clean up** as soon as it's merged into `main` (the local one: no need to wait for a push), in the same go and without
  asking: stop its dev server, then from the main folder `git worktree remove .worktrees/<issue>` and `git branch -d
  <branch>`. Never remove one with uncommitted changes, nor force it (`--force`, `-D`): if git refuses, say why.
- The build database (`just db-up`) and `git stash` are shared: no export while another agent's runs, and a WIP
  commit rather than a stash.

## Pushing: with or without a deploy

| The user says | Do |
| --- | --- |
| "push", "deploy" | commit; `just deploy`, or push `main` as it is: the push deploys |
| "push, no deploy" | commit with **`[skip ci]`** in the message, then push `main` |
| "deploy" with nothing new | `gh workflow run deploy.yml` (a run by hand always deploys) |

- **`just deploy`**: refuses with uncommitted changes; type-checks and builds the app first (`npx tsc -b`, `vite
  build`: fail here, not in the Action), then runs the app's and the scripts' tests and the lint; merges the current branch into `main` (fast-forward from `origin/main`
  first); pushes; goes back to the branch; finds the run for that commit and follows it (`gh run watch`).
- **`[skip ci]` only skips that push's run.** The next run that deploys builds whatever `main` is then, so a skipped
  commit goes live with it: a push, a run by hand, or the **forecast refresh every 3 hours** (when
  MeteoSwiss has a newer run; below). "No deploy" means "not now", not "never": a change that must not go live
  stays off `main` (a branch).
- A commit that only touches what the site doesn't show (`.claude/`, `qa/`, `doc/`, `data/` scripts) gets
  `[skip ci]` too: a deploy would change nothing.

## Two deployments: the data and the app

### The data (`just publish-data`)

The static data bundle (`data/processed/static/`: stages, trails, lifts, webcams, places… made locally from PostGIS)
isn't in git. It goes to a **GitHub Release**:

1. `just export-static` (the bundle from the build database), or `just fetch-data` (the current Release's, to change
   a part of it, or only to work on the app).
2. `just publish-data`: refuses without `stages.json` or with a `personal/` folder, when `origin/main`
   has a newer `data/release.txt`, when the bundle comes from another Release than the current one, or when it has
   much less in it (`data/export/release.py`; `--force` for the last two, only when the user says so); tars the bundle as
   `walter-data.tar.gz` into a new Release `data-YYYYMMDD-HHMM`; writes that tag in **`data/release.txt`**.
3. **Commit `data/release.txt` and push** (a deploy): the site uses the new data only then. Until it's pushed, the
   Release is there but unused.

- Going back to older data: put its tag in `data/release.txt` and deploy.
- `just publish-data` publishes on GitHub (a Release is public): only when the user asks for it.

### The app (a deploy)

The **Checks** workflow (`checks.yml`) runs on every push to `main` and pull request: the data scripts' lint and tests, the runners' tests, the app's
lint. It holds back no deploy: a failure shows on the commit and is mailed.

The **Deploy** workflow (`deploy.yml`) has two parts that don't wait for each other:

- **`weather`** makes the weather and keeps it in the Action's cache. It can take 14 minutes, and isn't in the deploys' queue.
  - Fog, snow, wind and clouds (`refresh.py`): on MeteoSwiss's newest ICON-CH1 run (ICON-CH2 for days 3-5), again only when there's a newer
    run or the scripts have changed. When MeteoSwiss's catalogue is down, or they aren't made in 20 minutes, `refresh.sh` goes on
    with those made last.
  - Always afresh: the local forecast (`forecast.py`), the SLF's avalanche bulletin (`avalanches.py`), the season's accidents
    (`accidents.py`) and the closures on each hike (`ways.py`, for the sort Best for this day).
  - A script that fails leaves what was made last, and only warns.
- **`site`** (`site.yml`) puts the site online in about 2 minutes, asking none of those providers:
  1. `main` as it is now: `npm ci`, `npm test`, `npm run build` in `app/` (the secrets `OJP_API_KEY`, `MAPILLARY_TOKEN` passed to the build).
  2. The Release named in `data/release.txt` unpacked into `app/dist/data/` (fails if the file is missing).
  3. The weather made last over it (`add_to_site.sh`); a kind never made keeps the Release's copy (none for wind and clouds).
  4. **No personal data**: the build fails if `app/dist/data/personal` exists.
  5. The new version (`web/`) built into `app/dist/next/`, for https://heywalter.ch/next/, on the same `/data/`. If its tests or build fail,
     the site goes online without it, with a warning.
  6. Uploaded to GitHub Pages and deployed (`concurrency: pages`: one at a time; a waiting one gives its place to a later one, which
     has all it had).

**A push doesn't make the weather**: the site goes online with the weather made last, unless a script in `data/weather/` has changed.
Then that push makes it all first (up to 14 minutes), as the app may need the new form.

## The GitHub Action and the cron jobs

`deploy.yml` runs on:

| Trigger | Deploys |
| --- | --- |
| **push to `main`** (without `[skip ci]`) | always, with the weather made last |
| **by hand**, `gh workflow run deploy.yml` | always, with the weather made afresh first |
| **by hand with `only_if_newer`** (what cron-job.org sends, every 3 hours at :37) | only when MeteoSwiss has a newer fog, snow, wind or clouds run than the site's |
| **`schedule` `37 */3 * * *`** (GitHub's own, a fallback) | the same, only if newer |
| **`schedule` `41 4 1 * *`** (monthly) | nothing: the keepalive |

- **The `fresh` job** (under a minute) asks MeteoSwiss's catalogue for each model's newest run and compares it with the
  site's `data/<kind>/index.json`; on any doubt it says "newer", so the site is deployed. Most
  find a newer run (ICON-CH1 runs every 3 h, online ~2.5 h later; ICON-CH2 every 6 h, up to an hour after it).
- **cron-job.org** (`doc/cron-jobs.md`): GitHub drops most scheduled runs (Dec 2026: ~2 of 24 started), so an outside
  job, "Walter: Deploy every 3 hours (only if newer forecast)", POSTs a `workflow_dispatch` with `only_if_newer` every
  3 hours at :37, UTC. Its token is a fine-grained PAT with **Actions: Read and write** on this repository only,
  kept in `.secrets/github.token` (never committed). **It expires**: then the job gets 401 and the forecast stops
  refreshing; renew it as `doc/cron-jobs.md` says.
- **The keepalive** re-enables the workflow monthly, as GitHub turns schedules off after 60 days without a commit.
- Checking: `gh run list --workflow deploy.yml` (the event says which trigger: `push`, `workflow_dispatch`,
  `schedule`), `gh run watch <id>`, `gh run view <id> --log-failed`; the cron-job.org dashboard for the job's calls
  (204 fine, 401 token expired, 403 no Actions write, 404 no access).
- **Secrets**: `OJP_API_KEY`, `MAPILLARY_TOKEN` in the repository's Actions secrets (`gh secret set`), then
  `gh workflow run deploy.yml` to rebuild with them (README, Configuration).
- **Locally nothing refreshes the forecast**: run `just weather` (`just dev` only says when it's old).

## Versions and release notes

- **Release notes**: add to the Unreleased section of `doc/release-notes.md` as you go, in words for the people
  using Walter (a TODO issue done goes there, unless there is nothing for them to see; the `linear` skill).
- **A version** (`version` in `app/package.json`, shown in About with the commit and build date) for a release worth
  noting, and always with a store migration (`app/src/storage/migrations/`, safe to run twice): bump it, give
  Unreleased that version and the date, commit "Version x.y.z".
- The data's Releases (`data-…`) are not app versions: they're named by date and only `data/release.txt` points at
  one.

## Never

- Deploy, publish data or push to `main` unless the user's current message asks for it.
- Push anything personal: `experimental/raw/`, `experimental/processed/`, `.secrets/`, `.tmp/`, `qa/.runs/` stay local (gitignored).
- Force-push `main`, skip hooks, or add AI attribution to a commit.
