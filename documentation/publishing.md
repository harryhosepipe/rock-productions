# Automatic publishing

Sanity sends a webhook to Vercel when published website content changes. Vercel builds the latest code on `main`, reads published Sanity content during the Astro build, and updates the production website after a successful deployment. Editors only need to publish and wait for that build to finish. Draft edits stay private.

## Production rollout

The hooks were configured and tested on 2026-10-19. At setup time, production `main` was commit `6e82df89be0ab9cd4f664ebcd603488658f6e675`; its pages did not yet fetch Sanity content. The integration is on `feat/sanity-fetching`. Release that integration to `main` before expecting published content to change the live website. A successful webhook rebuilds the configured Git branch; it does not deploy local files or merge branches.

The updated client guidance in `studio/components/StudioGuide.tsx` is ready for that rollout. Deploy the Studio with `vp run studio:deploy` after releasing the frontend integration, so its publishing instructions match the live website. The hosted Studio was not redeployed during webhook setup.

## Configuration

- Sanity project: **Rock Productions**, `youin7wv`.
- Dataset: `production`.
- Sanity webhook: **Update live website**, ID `2BJ37TfhVjFf2GSn`.
- Vercel team: `pablos-projects-f1fc251e`.
- Vercel project: **rock-productions**, `prj_8SSlyixFVmJH1wHCAtIgXeiPsjWr`.
- Vercel Deploy Hook: **Sanity content published**, branch `main`.
- Production URL: <https://rock-productions.vercel.app>.

Manage the webhook in [Sanity project settings → API → Webhooks](https://www.sanity.io/manage/project/youin7wv). Manage the receiving hook in [Vercel project settings → Git](https://vercel.com/pablos-projects-f1fc251e/rock-productions/settings/git).

The Sanity webhook is enabled, uses `POST`, has API version `v2025-02-19`, and triggers on `create`, `update`, and `delete`. Both draft and version events are disabled. Its projection is `{}` because Vercel does not need document contents. The filter is:

```groq
_type in [
  "homePage", "workPage", "aboutPage", "servicesPage", "incentivesPage",
  "project", "client", "director", "location", "contactDetails", "websiteSettings"
]
```

Create covers first publication; update covers subsequent publications and direct changes to published records; delete covers unpublishing and removal. Published portfolio ordering saves immediately and therefore also starts a build, without publishing other draft changes. Standalone image/file asset uploads do not match the filter. Add new frontend document types to the filter when introducing them.

The Deploy Hook URL is a credential. It lives in Sanity's webhook settings and Vercel's project settings, not in this repository or a Studio/browser environment variable. No Vercel API token is needed for delivery. Revoke and replace the hook if its URL is exposed, then update the Sanity webhook's destination.

## Verification and troubleshooting

Setup was verified by writing the existing published `websiteSettings.siteName` value back unchanged with an `ifRevisionID` guard. A readback confirmed that only revision/update metadata changed; all published content remained identical and drafts were untouched. Sanity recorded a successful HTTP `201` delivery. The corresponding production deployment, `dpl_BR7jYuCr4d7uNAh6Dkf2Rhyiojck`, reached `READY` and was assigned the production alias.

For future checks, publish an intended content change, inspect the webhook delivery log in Sanity, then inspect the matching **Sanity content published** deployment in Vercel. Delivery success means Vercel accepted the job; confirm that the build also succeeds and the live page reflects the change. If a build fails, inspect its logs and retry after correcting the build issue. If a successful deployment still shows old content, verify the production branch contains the relevant Sanity query and page integration.

For bulk publishing or migration scripts, account for one webhook per changed document. Vercel currently limits deploy-hook requests to 60 per hour per project. Disable the Sanity webhook during a large import, re-enable it afterward, and trigger one deployment from Vercel. The direct connection has no custom debounce or build-status display inside Studio.

References: [Sanity webhooks](https://www.sanity.io/docs/content-lake/webhooks), [Vercel Deploy Hooks](https://vercel.com/docs/deploy-hooks).
