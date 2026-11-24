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

The homepage, Work listing, individual project pages, Locations library, client logo strip, contact details, and shared website settings read published Sanity content when Astro builds. Other page editors are available in Studio but still need their frontend routes. `vp run validate` checks and builds both applications.

See [the Studio README](studio/README.md) for editing and deployment details and [Sanity's deployment documentation](https://www.sanity.io/docs/studio/deployment) for hosted Studio behavior.

Publishing now queues changes in Studio’s **Website updates** panel. Clients choose **Rebuild website** when ready; publishing, unpublishing, deletion, and ordering do not automatically rebuild. The button triggers a Vercel Deploy Hook through a Sanity webhook. See [website updates](documentation/publishing.md) for the setup and recovery.

## Managing projects

Maintain campaigns in **Studio → Projects**. Each campaign has one document, reused by its detail page, portfolio cards, and homepage highlights.

- **All projects · drag to reorder** controls the portfolio sequence. Use Space to pick up a focused drag handle, arrow keys to move it, Space to drop, or Escape to cancel. Ordering saves immediately, including on the published record; it appears on the website after the next build.
- **Motion** and **Photo** are filtered editing views. A campaign can appear in both categories. Reorder the full portfolio in All projects.
- Edit titles, stable URL names, production types, client references, descriptions, and credits under **Project details**. Add the cover, gallery, image descriptions, captions, credits, and Vimeo/YouTube links under **Images & films**. Gallery and film arrays retain their editorial order. Use distinct URL names for campaigns with the same title; `motion`, `photo`, and `index` are reserved.
- Add an optional **Cover video** under Images & films for a muted, looping Work-page preview. Use a short MP4 (H.264 recommended) or WebM, up to 10 MB. Keep the cover image as the fallback. Preview playback pauses in list view, for hidden results, and outside the viewport; visitors can pause previews, and reduced motion uses still images. Publish, then use Website updates → Rebuild website when ready.
- Select and reorder homepage highlights separately under **Home page → Selected work**. This references project documents and does not change the full portfolio order.
- Content edits save as drafts. Publish the campaign, then open Website updates and choose Rebuild website. Changes appear after deployment finishes (see [website updates](documentation/publishing.md)). The local development server reads published content on navigation/reload; this is not a draft preview.

The website generates `/work/<slug>/` for every published project with a title, URL name, and cover. One template handles photography, films, and mixed campaigns; adding a campaign requires no new source file. Original `.html` project paths emit static redirect documents pointing to the current slug. A production host can later replace those documents with HTTP redirects.

Project code is organized around these files:

- `studio/schemaTypes/project.ts`: editor fields, validation, and list previews.
- `studio/editorStructure.ts`: project views and drag ordering.
- `src/lib/projects.ts`: shared card projections, portfolio ordering, and full project query.
- `src/lib/projectPaths.ts`: URL rules shared with Studio.
- `src/pages/work/[slug].astro`: generates project routes and previous/next links.
- `src/components/ProjectPage.astro` and `ProjectFilm.astro`: shared presentation.
- `src/pages/work/[legacy].html.ts`: legacy project redirects.

`studio/imports/projects.json` is the original migration snapshot, not an ongoing editing source. Imported photographs are stored in Sanity and rendered through Astro's `Image`; videos remain on Vimeo/YouTube. Existing `sourceUrl` and numeric `sortOrder` fields remain as hidden migration metadata.

Ordering ranks were initialized from the existing portfolio sequence. For another dataset/import, preview missing ranks with `vp exec --filter @rock-productions/studio sanity exec scripts/seedProjectOrder.ts --with-user-token`; append `-- --apply` to fill them. The script preserves existing ranks and synchronizes missing ranks across published/draft counterparts, guarded by document revisions. It does not publish drafts or overwrite campaign content. New Studio projects receive a rank automatically at the end of the list.

## Finding and managing locations

`/locations/` renders all published location photographs from Sanity. The main menu and the homepage's Find your location link open this library. Page layout and introduction copy live in `src/pages/locations/index.astro`; photographs and searchable metadata are edited in **Studio → Locations**.

The homepage displays one photograph per category in a looping swipe/drag carousel. Choose these photographs in **Studio → Home page → Featured locations → Photograph for each category**. Empty or unusable selections fall back to published photographs in the category, preferring distinct images. Publish the homepage changes and rebuild the website to update the live carousel.

- Use the eight location type filters individually or together. Selected types are alternatives (Coast **or** Towns); the search narrows that selection. Every search word must match a photograph's name, description, image description/caption, type label, or optional scouting keywords. Search ignores case, punctuation, accents, and the stroke in Maltese Ħ.
- Search and type selection are stored in `q` and repeated `type` URL parameters, so a filtered view can be bookmarked or shared. Counts on the type filters reflect the current text search; photographs can belong to multiple types.
- Open a photograph for a larger view, caption/description, credit, previous/next matching image, a copyable location link, and an enquiry email prefilled with that reference. Shared photograph links use the Sanity document ID in `location`, so renaming or reordering a record does not break its reference. Images are visual references; access, permits, and production arrangements are confirmed with the location team.
- Non-matching photographs fade out before the remaining masonry cards move and resize. Animations use the browser's Web Animations API, cancel stale updates when filters change quickly, and respect reduced motion. Without JavaScript the full image library remains available as an ordinary responsive grid with full-size image links.
- Add **Scouting keywords** in Studio for confirmed visual details that are useful in a brief, such as rooftop, limestone, modern, or period. Shared type labels live in `src/lib/locationCategories.ts` and are re-exported for Studio; they are not duplicated in a separate frontend taxonomy.

The implementation is split into `src/lib/locations.ts` (published data query), `locationSearch.ts` (search and URL rules), `src/components/LocationGallery.astro` (semantic markup and styles), and `src/scripts/locationBrowser.ts` (masonry, animation, and viewer lifecycle). The custom element reconnects when navigating through Astro's ClientRouter and disconnects observers, listeners, timers, and animations when leaving the page.

`studio/scripts/seedLocationsNavigation.ts` added the Locations page destination after Work in the existing Website settings menu. Its dry run is `vp exec --filter @rock-productions/studio sanity exec scripts/seedLocationsNavigation.ts --with-user-token`; add `-- --apply` only to apply missing changes. It is idempotent, preserves menu labels/keys and unrelated entries, updates existing published/draft settings independently, and guards writes with document revisions. Changes to published settings join the Website updates list; rebuild when ready.
