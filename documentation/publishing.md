# Website updates

Clients publish documents normally, then open **Website updates** in the Studio’s left navigation and choose **Rebuild website**. Publishing, unpublishing, deleting published documents, and changing published portfolio ordering do not rebuild the website on their own. Drafts and release versions never appear in the updates list.

## How it works

1. **Rebuild website** saves a snapshot of the published website documents and the request time (`requestedAt`) to the fixed Sanity document `websiteDeploymentState`. The write uses the signed-in Studio user's client, so Sanity's own permissions decide who can rebuild.
2. A Sanity webhook on that document posts to the website project's Vercel Deploy Hook.
3. Vercel rebuilds `main`. Astro reads the current published content during the build.

There is no separate service. The deploy hook URL lives only in the Sanity webhook settings and is never sent to the browser.

The panel lists every published document whose revision differs from the saved snapshot, newest first. Unpublished or deleted items appear alphabetically after publications because their removal time is not recorded. `studio/websiteUpdates.ts` holds the document allowlist (Home, Work, About, Services, Incentives, the Locations and Directors page settings, Projects, Clients, Directors, Locations, Contact details, and Website settings). Add new frontend document types there.

The Studio cannot see Vercel's build result. For 10 minutes after a request the panel shows the rebuild as in progress, and the button stays disabled unless something new is published. After that the list is clear and the button is available again, so a client can rebuild again if a build failed. The list clears when the rebuild is requested, not when it succeeds: if a build fails, check Vercel and rebuild again.

## Hosted settings

- Sanity project: **Rock Productions**, `youin7wv`, dataset `production`.
- Studio: <https://rock-productions.sanity.studio/>, panel `/website/updates`.
- Public website: <https://rock-productions.vercel.app>.
- Vercel website project: `rock-productions`, `prj_8SSlyixFVmJH1wHCAtIgXeiPsjWr`, production branch `main`.
- Deploy Hook on the website project: **Studio manual rebuild**, branch `main`.
- Sanity webhook: **Studio manual rebuild**, POST to the Deploy Hook URL, dataset `production`, create and update events, filter `_id == "websiteDeploymentState"`, no projection, draft and version events disabled.
- Keep the old **Update live website** webhook disabled. Do not run automatic and manual rebuilds at the same time.

Never put the Deploy Hook URL in Studio code, public environment variables, logs, or this repository. Anyone with the URL can start a build. If it leaks, delete the hook in Vercel, create a new one, and update the Sanity webhook.

### Skip Studio-only website builds

The website project's **Ignored Build Step** is `bash scripts/ignore-build.sh`. It skips a Git push that only changes `studio/`, unless a rebuild was requested in the last 15 minutes. The request time is the state document's server-set `_updatedAt`, so an editor's wrong computer clock cannot cause a skip. Deploy Hook builds use the same commit as the previous deployment, so the request time is what lets them through. If the state or the previous commit cannot be read, the build continues. Vercel fails the deployment if the script itself is missing, so set this only once the script is on `main`.

To force a build from the Vercel dashboard, uncheck **Use project's Ignore Build Step** when redeploying. To disable the rule, reset the Ignored Build Step to Automatic.

## Development

Run `vp run validate` for the website and Studio checks, tests, and builds. Deploy Studio changes with `vp run studio:deploy --yes --schema-required`.

## Verification

Publish an intended edit and confirm it appears in Website updates without starting a Vercel deployment. Click Rebuild website once and confirm a production deployment starts in Vercel and finishes, and that the live website shows the change. In Sanity, the webhook's delivery log shows each call to Vercel.

To return to automatic rebuilds on every publish, disable the **Studio manual rebuild** webhook and re-enable **Update live website**, and update the Studio guidance to match.

References: [Sanity webhooks](https://www.sanity.io/docs/content-lake/webhooks), [Vercel Deploy Hooks](https://vercel.com/docs/deploy-hooks), [Vercel Ignored Build Step](https://vercel.com/docs/project-configuration/project-settings#ignored-build-step).
