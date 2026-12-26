---
name: qa
description: 'Run Walter''s test cases (qa/testcases/*.md) with AI agents, regressions first, all of them, a set count (e.g. "run 12 testcases"), or for a set time, reporting after every test and writing bugs immediately to qa/BUGS.md. Use when the user says "run the tests", "run 12 testcases", "run test(s) for 30 min", "run the tests for an hour", "run QA", "run the test cases", or asks which test cases are failing or haven''t run lately.'
---

# QA: Walter's test cases

The runner is `qa/runner/run.mjs` (`just qa`, documented in `qa/README.md`). Each case runs in its own
headless `claude -p` or `agy -p` agent driving its own headless Chrome; every result goes to `qa/.runs/qa.db`,
and each FAIL to the bug list `qa/BUGS.md` (one line per case and target, `- QA <id> [<target>] …`, replacing
that case's earlier line).

## "Run the tests" / "Run N testcases" / "Run test(s) for <time>"

1. **Scope**:
   - **Count**: if the user asks for N cases (e.g. `run 12 testcases`), take the first N from the priority list.
   - **Time**: if they give a duration (`30m`, `1h`, `1h30m`), stop starting new cases once that budget is reached.
   - **Target**: `desktop` unless they name `mobile` or `all` (phone and desktop double the cases).
   - **Name**: an area (`SF`), a case (`SF-01`) or title words if they narrow it; else none.
2. **The forecast** (project rule): if `data/processed/static/fog/`, `snow/`, `wind/`, `clouds/` or `forecast/` is older
   than today's runs, run `just weather` first: it refreshes them all.
3. **Get the priority order**: run `QA_DRY=1 node qa/runner/run.mjs <target> [name]` (recent regressions first, then
   new or changed cases, then the least recently run). Tell the user the cases queued.
4. **Run and report after every test**:
   - Run each case with `node qa/runner/run.mjs <target> <id>` so you get its result as soon as it finishes (do not
     queue a silent background batch that only reports at the very end).
   - **After every single test**, immediately report to the user whether it **PASSED**, **FAILED**, **SKIPPED** or
     **ERRORED**, with the case ID, title, time, and (on failure) what differed and whether it looks like an app bug
     or test-case wording.
   - **Write immediately to `qa/BUGS.md`** whenever a test fails or you find a bug: `qa/runner/run.mjs` appends/updates
     the `- QA <id> [<target>] …` line on FAIL; verify it is in `qa/BUGS.md` right away and add any additional bug
     spotted immediately (never wait until the end of the run).
5. **When the run ends**, give a short final summary:
   - new failures (passed or never ran before, fails now), each with its one-line note;
   - fixed (failed before, passes now);
   - still failing;
   - skipped, errors (an agent that gave no verdict: usually the setup, not the app), out of quota, not run;
   - the tally, total time used, and the report folder(s).
   Use `just qa-status <target>` for what came before. Don't fix anything unless the user asks.

## "What's failing?" / "What hasn't run?"

For the user to look at themselves: `just qa-ui` (http://127.0.0.1:8097/), what broke and since when, each case's
history with the agents' accounts, every run, the one going on live.

`just qa-status [target] [name]`: every case under REGRESSION (last run FAIL or ERROR), NEW (never run, or its
text changed since), OK and SKIPPED, with when it last ran and how many of its runs failed.

## Don't

- Run multiple QA cases in parallel (keep `QA_JOBS=1`): each case launches its own agent and headless Chrome with
  SwiftShader WebGL, which can exhaust memory.
- Run them against the live site: QA is only for the local dev server (`just dev`, or `QA_URL` for a worktree's port).
- Run the cases yourself in a browser instead of the runner: the history would miss them.
- Pipe the runner's output through `head` or similar while it runs: a closed output stops the run.
- Edit `qa/.runs/qa.db` by hand.
