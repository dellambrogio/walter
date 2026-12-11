---
name: qa
description: Run Walter's test cases (testcases/*.md) with AI agents, regressions first, all of them or for a set time, and report what failed. Use when the user says "run the tests", "run test(s) for 30 min", "run the tests for an hour", "run QA", "run the test cases", or asks which test cases are failing or haven't run lately.
---

# QA: Walter's test cases, all or for a set time

The runner is `tools/qa/run.mjs` (`just qa`, documented in `testcases/README.md`). Each case runs in its own
headless `claude -p` agent driving its own headless Chrome; every result goes to `.test-runs/history.json`, and each FAIL to the bug list `.tmp/BUGS.md` (one line per
case and target, `- QA <id> [<target>] …`, replacing that case's earlier line).

## "Run the tests" / "Run test(s) for <time>"

1. **The time**: what the user said, as `30m`, `1h`, `1h30m`, passed as `--for <time>`. No time given: no
   `--for`, every case runs (don't ask). **Target**: `desktop` unless they name `mobile` or `all` (phone and
   desktop double the cases). **Name**: an area (`SF`), a case (`SF-01`) or title words if they narrow it;
   else none.
2. **Fog and snow** (project rule): if `data/processed/static/fog/` or `snow/` is older than today's runs, run
   `just fog` and `just snow` first.
3. **Run it in the background**, so the conversation stays free and the time cap holds without you:
   Bash with `run_in_background: true`:
   `node tools/qa/run.mjs <target> [name] [--for <time>]`
   The runner picks the order (recent regressions, then new or changed cases, then the least recently run);
   with `--for` it starts a case only if it fits in the time left and stops the agents still running at the
   limit. Don't poll it: you're called back when it ends. Tell the user it's started, for how long, and the first cases
   (`QA_DRY=1 node tools/qa/run.mjs <target> [name] [--for <time>] | head`).
4. **When it ends**, read the run's `report.md` (its folder is the last line of the output) and report:
   - new failures (a case that passed or never ran before and fails now), each with the agent's one-line note;
   - fixed (failed before, passes now);
   - still failing;
   - skipped, errors (an agent that gave no verdict: usually the setup, not the app), out of quota, not run (time limit or quota);
   - with no time limit, how long it took (a full desktop run is ~150 cases: hours at 3 agents at a time);
   - the tally, the time used and the report's folder.
   Use `just qa-status <target>` for what came before. Don't fix anything unless the user asks; a failure may
   be the case's wording rather than the app, so say which you think it is.

## "What's failing?" / "What hasn't run?"

`just qa-status [target] [name]`: every case under REGRESSION (last run FAIL or ERROR), NEW (never run, or its
text changed since), OK and SKIPPED, with when it last ran and how many of its runs failed.

## Don't

- Run the cases yourself in a browser instead of the runner: the history would miss them.
- Pipe the runner's output through `head` or similar while it runs: a closed output stops the run.
- Edit `.test-runs/history.json` by hand.
