# Forecast refresh every 3 hours (cron-job.org)

The site's fog, snow depth, wind and clouds forecast is made by the Deploy workflow (`.github/workflows/deploy.yml`) from
MeteoSwiss's newest ICON-CH1/CH2 run. Deploy has a `schedule` of its own (the same hours), but GitHub drops most scheduled
runs (Dec 2026: ~2 of 24 hourly ones started), so an outside cron starts it instead.

## The job

On [cron-job.org](https://console.cron-job.org/jobs) (the maintainer's account), job **Walter: Deploy every 3 hours (only if
newer forecast)**:

| Setting        | Value                                                                                       |
|----------------|---------------------------------------------------------------------------------------------|
| URL            | `https://api.github.com/repos/<owner>/walter/actions/workflows/deploy.yml/dispatches`      |
| Schedule       | `37 */3 * * *`, time zone **UTC** (00:37, 03:37, …; off the busy full hour)                 |
| Method         | `POST`                                                                                      |
| Body           | `{"ref":"main","inputs":{"only_if_newer":"true"}}`                                          |
| Header         | `Accept: application/vnd.github+json`                                                       |
| Header         | `Content-Type: application/json`                                                            |
| Header         | `Authorization: Bearer <token>`                                                             |

`<owner>` is the GitHub account that holds the repository (`gh repo view --json nameWithOwner`).

GitHub answers **204** (no content) when the run is started. With `only_if_newer`, Deploy's `fresh` job checks in
about a minute whether MeteoSwiss has a newer fog, snow, wind or clouds run than the site's, or the SLF a changed avalanche bulletin, and
only then makes the weather and puts the site online with it (most runs find one). A push made meanwhile doesn't wait for it.

Why these hours: ICON-CH1's run (every 3 h) is online ~2.5 h after its start, and ICON-CH2's (every 6 h) up to an hour
after that. Asked every hour, the two often made two full deploys; at :37 past every third hour UTC both are usually
online. In UTC, not Europe/Zurich, so that summer time doesn't move the checks away from the models' runs.

## The token

A fine-grained personal access token on GitHub (Settings → Developer settings → Fine-grained tokens):

- Repository access: only this repository
- Permissions: **Actions: Read and write** (nothing else)

The local copy is in `.secrets/github.token` (gitignored). Never commit it or paste it anywhere else.

**It expires.** When it does, the job gets 401 and the forecast stops refreshing. To renew: regenerate the token on
GitHub, put it in `.secrets/github.token` and in the job's `Authorization` header (`Bearer ` + token), then Test run
on cron-job.org.

## Checking it

- The [cron-job.org dashboard](https://console.cron-job.org/dashboard) shows the job's recent calls and whether they
  worked; the job itself is under [Cronjobs](https://console.cron-job.org/jobs).
- `gh run list --workflow deploy.yml` shows the runs it started (event `workflow_dispatch`, at :37 every 3 hours).
- cron-job.org's job history shows each call's status: 204 is fine, 401 is a bad or expired token (or a value
  missing `Bearer `), 403 a token without Actions write, 404 a token without access to the repository.
- To try the token from here:

  ```sh
  curl -s -o /dev/null -w '%{http_code}\n' -X POST \
    -H "Authorization: Bearer $(tr -d '[:space:]' < .secrets/github.token)" \
    -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/$(gh repo view --json nameWithOwner -q .nameWithOwner)/actions/workflows/deploy.yml/dispatches" \
    -d '{"ref":"main","inputs":{"only_if_newer":"true"}}'
  ```

## History

Until Dec 2026 a workflow of our own, Tick (`tick.yml`), did this: it started Deploy, slept 59 minutes and started
itself again, so a runner was busy all day. The cron job replaced it, every hour at first.

Deploy's own `schedule` stays as a fallback, and its monthly keepalive stops GitHub from turning the schedule off
after 60 days without a commit.
