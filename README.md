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
```

Read `AGENTS.md`, `STYLING.md`, and `documentation/vite-plus.md` before making changes.
