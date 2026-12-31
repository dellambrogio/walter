# API keys

Each key is read from its environment variable, else from its file in `.secrets/` (git-ignored). Without one,
everything works except what it's for.

| Key | Local file | Environment / repository secret | Used by | Public? | Without it |
|---|---|---|---|---|---|
| MySwitzerland | `.secrets/developer.myswitzerland.io` | `MYSWITZERLAND_API_KEY` (local only) | `just export-static` | no: the terms forbid passing it on | no stage descriptions |
| Open Journey Planner 2.0 | `.secrets/opentransportdata.swiss` | `OJP_API_KEY` | `vite build` / `just dev` | yes, in the site's JavaScript | no trip line on the map |
| Mapillary (only `app/`, the version before 1.0) | `.secrets/mapillary.access.token` | `MAPILLARY_TOKEN` (local only) | `just dev-app` | yes, in the page's JavaScript | no street-level photos |

- **MySwitzerland**: sign up at https://developer.myswitzerland.io/sign-up/ (the key comes by email).
- **Open Journey Planner**: register at https://api-manager.opentransportdata.swiss, create an application
  subscribed to the OJP 2.0 API and copy its token (not the hash). Sent as `Authorization: Bearer <key>`.
- **Mapillary**: at https://www.mapillary.com/dashboard/developers register an application with Read access and
  copy its **Client token** (starts with `MLY|`), not the Client secret: that one works for map tiles but its
  photo searches come back empty.

The two public keys are free keys for open data, limited by the APIs' quotas. The deploy workflow passes Open Journey
Planner's repository secret to the build; Mapillary isn't in the site since 1.0. To set one, or replace it after it leaked or was revoked:

```bash
tr -d ' \n\r' < .secrets/opentransportdata.swiss | gh secret set OJP_API_KEY
gh workflow run deploy.yml   # rebuild the site with it
```
