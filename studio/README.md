# Rock Productions Studio

Standalone Sanity Studio for project `youin7wv`, dataset `production`. Studio is deployed separately from the Astro website to a Sanity-hosted address.

Studio: <https://rock-productions.sanity.studio/>.

Use `vp install` at the repository root to install both workspace packages. Formatting and linting use the shared Vite+ configuration.

From the repository root, run `vp run studio:dev`, `vp run studio:check`, `vp run studio:build`, or `vp run studio:deploy`. Deployment uses your locally authenticated Sanity account; run `vp exec --filter @rock-productions/studio sanity login` if login is needed.

Add document definitions to `schemaTypes/` and register them in `schemaTypes/index.ts` when content modeling begins. The foundation deliberately contains no document schemas or sample content.

Manage members and permissions at <https://www.sanity.io/manage/project/youin7wv>. Studio authenticates editors directly with Sanity. Never add API tokens to Studio configuration or client-side environment variables.

Hosted Studio automatic updates are enabled in `sanity.cli.ts`. To deploy changed schemas or configuration, run `vp run studio:deploy` again.
