---
name: linear
description: 'Walter''s TODO list in Linear (team Walter, key WAL): its areas (a label each, A. Deploy and operations to O. Research), and how to post, plan, change and close a TODO issue or a Future idea. Use when the user says "add to the TODO", "add an issue", "for later", "future idea", names an issue (WAL-12, C.4), asks what''s planned or next, or when a TODO item is done.'
---

# Walter's TODO in Linear

The list: https://linear.app/wolfi-research/team/WAL/all (team **Walter**, key `WAL`), through the
`claude.ai Linear` connector's tools. If they aren't there, say so: don't write the item somewhere else instead.

The repository is public and the list isn't: never copy issues' contents into a file that gets committed.

## Areas

An area is a part of Walter: a label of the group **Area** (`Area › Map layers`). Every issue has one, and only one:

| Area (its letter, then the label's name) | What goes in it |
| --- | --- |
| A. Deploy and operations | the deploy, cron jobs, the site's running, analytics |
| B. Data providers | the services Walter gets data from: terms, credit, access, new data from them |
| C. Map layers | what's drawn on the map: layers, symbols, colours, base maps |
| D. Local hikes | hikes from regional sites, beyond SchweizMobil's |
| E. Modes | the activities (hiking, cross-country skiing, sledging, canoeing…) |
| F. Preview and fly | the flight along a route |
| G. Stages and trip planning | the stage panel, the timetable, calendar, planning a day or several |
| H. My Hikes | drawing, editing and keeping one's own hikes |
| I. Phone | what's for the phone only |
| J. Offline and install | offline maps, the installable app |
| K. App | the app as a whole: search, settings, languages, shortcuts, accessibility |
| L. Hikes from my history | hikes found in the Google Timeline, GPX files, photos |
| M. Coverage | which trails and stages are done, and the stats |
| N. Friends | sharing with other people (would need accounts) |
| O. Research | looking at other apps and sources for ideas |

B's one "Terms" issue (B.20) asks, for each provider: may Walter use its data on the public site? Its licence or terms, the credit it
asks for and where Walter shows it, rate limits or fair use, whether it needs a key or a contract, and what to change
or ask if not. A new provider gets a line in its checklist, not an issue of its own.

If none fits, ask before making a new label in the group (the next letter, P, in its description).

## Versions

Each version of Walter is a Linear **project** (v1.0, v2.0, v3.0), with issues from any area; **Future** is the project
for ideas without a version. Every issue goes in one of them. What each version is for is in Linear only.

- A TODO goes in the version the user names; if they name none, ask which. An idea goes in Future, unless they name a
  version: an idea can be in one and still be `Backlog`.
- The team's views "v1.0 issues", "v2.0 issues" and "v3.0 issues" each show their project's issues.
- Make a new project only when the user asks for one.

## TODO or Future

| | TODO: planned | Future: an idea for later |
| --- | --- | --- |
| Status | `Todo` | `Backlog` |
| Title | with its number: `C.10 Wind: …` | no number |
| Priority | always one (below) | `No priority` |

"Add to the TODO" is a TODO; "for later", "an idea", "maybe one day" is Future.

| Priority | In Linear | Means |
| --- | --- | --- |
| P0 | Urgent (1) | now: broken, or due within days |
| P1 | High (2) | next |
| P2 | Medium (3) | later; the default when the user doesn't say |

## Posting an issue

1. **Look for it first** (`SearchEntities`, type `Issue`): if it's there, update that one.
2. **Find the area's label id**: `ListIssueLabels`, view `Team` (key `WAL`).
3. **A TODO's number**: `ListIssues` with the view `IssueLabel`, `archiveMode: "all"`, every page. The next one is the
   highest in the area plus one, counting done and canceled issues; numbers aren't reused, gaps aren't filled
   (C.9 was the Panorama, done before the list was in Linear).
4. **`CreateIssue`**, one call per issue:
   - `team`: `{"key": "WAL"}`
   - `project`: its version, or Future (Versions, above); `ListProjects` gives the ids
   - `title`: short, in English, what it brings or what's wrong
   - `description`: the details: what, why, files or layers it touches, links, where the idea comes from and when
     (`From the SchweizMobil app, checked 6 Dec 2026`). None when the title says it all
   - `state`: `{"name": "Todo"}` or `{"name": "Backlog"}`
   - `priority`: 1, 2 or 3 for a TODO; 0 for Future
   - `labels`: its area, and no other unless the user asks (`Bug`, `Feature` and `Improvement` exist); no assignee either
5. **Tell the user** its identifier, title, area and priority, with the link.

## Changing one

`UpdateIssue` takes the issue's UUID, which `RetrieveEntities` gives from `WAL-12`. For a number like `C.4`, find it
in its area: `C.4` and `WAL-4` are different issues.

- **A Future idea gets planned**: status `Todo`, the next number in front of its title, a priority.
- **Work starts**: `In Progress`.
- **Done**: `Done`, once the change is made and checked, and what it brings goes in the Unreleased section of
  `doc/release-notes.md`, in words for the people using Walter (nothing there if they'd see no difference).
- **Not wanted any more**: `Canceled`, only when the user says so. Issues aren't deleted.

QA's bugs stay in `qa/BUGS.md` (the `qa` skill); one becomes an issue only when the user asks.
