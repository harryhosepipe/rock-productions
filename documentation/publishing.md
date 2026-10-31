# Website updates

Clients publish documents normally, then open **Website updates** in the Studio’s left navigation and choose **Rebuild website**. Publishing, unpublishing, deleting published documents, and changing published portfolio ordering do not automatically rebuild the website. Drafts and release versions never appear in the updates list.

The panel shows one row per changed document, including its name, content type, and latest publication time, with the newest publications first and alphabetical ordering for matching times. Repeated publications of the same item become one row. Unpublished/deleted items retain their previous name and appear alphabetically after publications because their removal time is not recorded. The button is disabled when there are no pending changes or a rebuild is already running. It shows progress, the last successful website rebuild time, a live website link, and retry guidance after failures.

## How tracking works

`publishing/model.ts` compares current published document revisions with the snapshot from the last successful manual rebuild. Its allowlist covers Home, Work, About, Services, Incentives, the Locations and Directors page search settings, Projects, Clients, Directors, Locations, Contact details, and Website settings. Add new frontend document types there when introducing them.

Clicking Rebuild creates a `websiteBuildRequest` document through the signed-in Studio client. Sanity therefore enforces dataset write permissions; no deployment credential is sent to the browser. The service only accepts a signed Sanity webhook for these request documents. It reads the request back from Sanity, acquires a shared revision-guarded lock, captures the published metadata snapshot, and requests a deployment of `main` through a dedicated Vercel Deploy Hook.

Signed Vercel callbacks associate the deployment with that lock. Only a matching `deployment.promoted` event clears the captured changes and marks the website updated. Errors and cancellations preserve the prior successful snapshot. Duplicate requests/callbacks and callbacks from other projects, hooks, deployments, or earlier builds cannot clear the queue. Out-of-order completion events retry until the matching creation event is received.

Anything published after the build snapshot stays queued for the next rebuild. This is deliberately conservative: Astro reads current published content during its build, so a late publication might already be picked up, but the panel never silently clears it. This workflow does not freeze content or publish private drafts.

A build lock can be retried after 30 minutes if its callbacks never arrive. A request that has not reached the service after two minutes also offers retry guidance. Investigate callback delivery before retrying a genuinely long-running build.

## Hosted services

- Sanity project: **Rock Productions**, `youin7wv`, dataset `production`.
- Studio: <https://rock-productions.sanity.studio/>, panel `/website/updates`.
- Public website: <https://rock-productions.vercel.app>.
- Vercel website project: `rock-productions`, `prj_8SSlyixFVmJH1wHCAtIgXeiPsjWr`, production branch `main`.
- Separate Vercel service: `rock-productions-publishing`, `prj_0SOIcOtcccZqSg2SAdWd25HiPSvS`.
- Service URL: <https://rock-productions-publishing.vercel.app>.
- Manual Deploy Hook on the website project: **Studio manual rebuild**.
- Sanity build-request webhook: **Studio manual rebuild request**, POST to `/api/rebuild`, create events only, filter `_type == "websiteBuildRequest"`, projection `{ "requestId": _id }`, draft/version events disabled.
- Vercel account webhook: project-scoped events `deployment.created`, `deployment.promoted`, `deployment.error`, and `deployment.canceled`, POST to `/api/deployment`.
- The previous Sanity **Update live website** webhook is disabled. Keep it disabled while using this workflow.

The service is deployed separately so rebuilding `main` cannot replace its endpoints with an older website release. Git pushes can still trigger ordinary Vercel code deployments; manual control applies to content-driven rebuilds. A separate code deployment may include pending published content, so the panel can conservatively list it until the next successful manual rebuild.

### Skip Studio-only website builds

The website project's **Ignored Build Step** is configured through Vercel CLI to compare the current checkout with `VERCEL_GIT_PREVIOUS_SHA`, excluding `studio/`. Studio-only changes skip the website build; website files and shared root configuration or dependency changes still build. Missing Git history or a missing previous deployment allows the build to continue.

The command first checks the public Sanity publishing state. An active manual rebuild always proceeds, even when only Studio files changed or the Git commit is unchanged. If that state cannot be read, the build also proceeds. This preserves **Website updates → Rebuild website** without exposing any deployment credentials.

Current project setting:

```sh
curl -fsS --max-time 10 https://youin7wv.api.sanity.io/v1/data/doc/production/websiteDeploymentState | grep -Eq '"active":[[:space:]]*null' && git diff --quiet "$VERCEL_GIT_PREVIOUS_SHA" HEAD -- . ":!studio"
```

Vercel skips a build only when this command exits with `0`; any nonzero exit continues the build. To disable the rule, reset the website project's Ignored Build Step to Automatic. For a dashboard redeploy without an active Studio rebuild request, uncheck **Use project's Ignore Build Step** when a forced rebuild is intended.

## Credentials and operational records

The publishing service’s production environment contains `SANITY_WRITE_TOKEN`, `SANITY_WEBHOOK_SECRET`, `VERCEL_DEPLOY_HOOK`, `VERCEL_DEPLOY_HOOK_ID`, and `VERCEL_WEBHOOK_SECRET`. Store these only in Vercel’s sensitive environment variables and the corresponding webhook settings. No personal Vercel API token is needed at runtime. The dedicated Sanity token is project-scoped with the Editor role and is labelled **Rock Productions website publishing service**. Revoke it when retiring the service.

The fixed operational document `websiteDeploymentState` holds active/completed snapshots; request documents have generated IDs. They contain only published document metadata and build status, never secrets or draft contents. They are intentionally outside the editable content lists. The public dataset makes this metadata readable; writes require Sanity authentication. Do not delete or hand-edit the state during a build.

## Development and deployment

Run `vp run validate` for website/Studio checks, service type checking, tests, and both builds. Run `vp run publishing:check` for the service alone. No extra server runs inside Studio.

Deploy service changes from this directory with:

```sh
vercel deploy --prod --yes --cwd publishing --scope pablos-projects-f1fc251e
```

Deploy Studio changes with `vp run studio:deploy --yes --schema-required`. Repository changes stay uncommitted unless a commit is explicitly requested. Deploying the service or Studio does not commit source files.

After rotating a secret, update both ends and redeploy the service. The production service endpoints must remain publicly reachable for signed webhook delivery; their signatures provide authentication. Never expose the deploy-hook URL in Studio, public environment variables, logs, or documentation.

## Verification and recovery

Publish an intended edit and confirm it appears in Website updates without creating a Vercel deployment. Click Rebuild website once, confirm the button becomes unavailable, and inspect the Sanity request delivery and Vercel callbacks. Confirm production is serving the completed build before treating the queue as cleared. Test publications made while a build is running remain in the next-build list.

For a failure, inspect Vercel’s website build log and the delivery logs for both webhooks. The panel retains pending changes and offers retry. If creation callbacks arrive after promotion callbacks, Vercel retries the promotion delivery automatically. If a callback is missing entirely, repair delivery before attempting to change operational state. A stale lock does not mark any changes successful.

To roll back to automatic publishing, disable the build-request webhook and restore the previous **Update live website** webhook in Sanity. Coordinate the Studio guidance with that change. Do not enable both content automation and the manual workflow at once.

References: [Sanity webhooks](https://www.sanity.io/docs/content-lake/webhooks), [Vercel Deploy Hooks](https://vercel.com/docs/deploy-hooks), [Vercel webhook signatures and events](https://vercel.com/docs/webhooks/webhooks-api).
