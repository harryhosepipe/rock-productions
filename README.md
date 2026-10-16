# Rock Productions

The Rock Productions website, built with Astro. The client selected version 1 (the cinematic edit) for continued development.

## Development

Requires Node.js 22.22 or newer and pnpm 11.22, managed by Vite+.

Run all commands from the repository root (`Rock Productions/`).

| Command           | Purpose                                                     |
| ----------------- | ----------------------------------------------------------- |
| `vp install`      | Install dependencies                                        |
| `vp run dev`      | Start the development server                                |
| `vp run validate` | Check formatting, lint, types, Astro, CSS, tests, and build |
| `vp run build`    | Build the production site                                   |
| `vp run preview`  | Preview the production build                                |

The selected design is served at `/` from `src/pages/index.astro`. The former `/version-1/` address redirects to `/`.

## Archived designs

Versions 2 (the production journal) and 3 (the cinema concept) were archived on 13 October 2026 outside this repository:

```text
../Rock Productions Archive/2026-10-13/
  version-2/     Standalone Astro source snapshot
  version-3/     Standalone Astro source snapshot
  review-files/ Original review pages and version picker
```

Each archived design has its own source, assets, configuration, and lockfile. To revisit one, open its folder, run `vp install`, then `vp run dev`. The archived design is served at `/`.

Continue all active website work at this repository's root. Version selection pages, alternative components, and their unused assets have been removed from the active site. These archived design snapshots contain no Git metadata, installed dependencies, or generated builds.

The starter template, lens prototype, concepts, original media collection, extraction tools, and reference files were moved to `../Rock Productions Archive/2026-10-15/`. The website was moved from `web/` to the repository root with its Git history and existing changes preserved. The former empty workspace Git metadata is also backed up in that archive as `workspace-git-before-root-move/`.

## Project structure

```text
public/            Favicons, fonts, and public SVG assets
src/assets/        Images processed by Astro
src/components/    Website sections and reusable interface pieces
src/layouts/       Shared page shell
src/pages/         Website routes
src/styles/        Global tokens, styles, and compositions
studio/            Standalone Sanity Studio, hosted separately on sanity.studio
```

Read `AGENTS.md`, `STYLING.md`, and `documentation/vite-plus.md` before making changes.

## Sanity

The CMS foundation uses Sanity 6.19 with a separate Studio deployment. The project is **Rock Productions** (`youin7wv`), with a public `production` dataset. Manage it at <https://www.sanity.io/manage/project/youin7wv>.

Open Studio at <https://rock-productions.sanity.studio/> and sign in with an authorized Sanity account.

Run these commands from the repository root:

| Command                | Purpose                                     |
| ---------------------- | ------------------------------------------- |
| `vp run studio:dev`    | Start the standalone Studio locally         |
| `vp run studio:check`  | Type-check Studio configuration and schemas |
| `vp run studio:build`  | Build Studio independently of the website   |
| `vp run studio:deploy` | Deploy Studio to its Sanity-hosted address  |

The Astro read client is exported as `sanityClient` from `src/lib/sanity.ts`. It reads published content without an API token. Project IDs and dataset names are public identifiers; credentials must never be added to this client.

Studio is hosted separately at the owner's request to isolate the editing application from the public website. Editing requires Sanity authentication and project permissions. Published documents in the public dataset are readable through the Content API.

No content has been migrated. The schema list in `studio/schemaTypes/index.ts` is intentionally empty until content modeling begins. The website still renders its existing local content; publishing in Studio will affect it only after queries are connected and the static site is rebuilt. `vp run validate` checks and builds both applications.

See [the Studio README](studio/README.md) for editing and deployment details and [Sanity's deployment documentation](https://www.sanity.io/docs/studio/deployment) for hosted Studio behavior.
