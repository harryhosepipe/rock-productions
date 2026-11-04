# Image management research

Checked on 2026-11-04. The current `sanity` release on npm is 6.22.0, published 2026-11-03. This repo installs 6.21.0, and the hosted Studio runs 6.22.0 through auto-updates.[^npm-sanity][^rel-6-22] Code-level claims were read from the installed 6.21.0 packages and cross-checked against the 6.22.0 release notes.

## Summary

Keep Sanity's built-in image input and decide per field whether there is anything to choose. Most image fields here hold a photograph that belongs only to that document: portraits, logos, location photos, gallery photos and page heroes. Set those to upload-only with `options.sources: []`, which removes **Select** but keeps upload and drag-and-drop. Where reuse helps, such as social sharing images and the About opening photograph, extend the existing `ProjectImageSource` pattern into scoped pickers that offer only that document's own images. Sanity Media Library is an Enterprise-only add-on, and `sanity-plugin-media` still opens on the whole dataset, so neither fits this client better than scoped built-in sources.

## The problem in this Studio

The default **Select** dialog (source name `sanity-default`) queries every `sanity.imageAsset` in the dataset. It filters only by the field's `accept` MIME types, sorts by `_updatedAt` and loads 200 at a time.[^src-default-query] It has no way to scope results by document or field.

A read-only query of the public `production` dataset found 1,042 image assets. Only one has no published reference. They are used roughly as follows: 637 by projects, 179 by locations, 113 by directors, 75 by clients and 37 by singleton pages.[^live-query] The browser is long because it holds a lot of real content, not junk, so cleanup will not shorten it. Scoping what each field shows will.

## Option 1: Sanity Media Library

**What it is.** An organization-level asset app that runs inside the Sanity Dashboard. Assets live in a library dataset separate from project datasets and can be used across projects and datasets.[^ml-intro] Features include:

- aspects: schema-defined custom metadata used for filtering and organization
- nested folders, with shortcuts that place one asset in several folders
- collections
- public or private visibility
- previews for video, PDF, audio and Lottie/Rive
- versions, which `currentVersion` points to[^ml-intro][^ml-link]

Recent changelog entries add list view, sorting by modified date, folder descriptions and video versioning.[^ml-changelog]

**Status.** No current docs page or changelog entry I found labels Media Library as beta or as generally available. The Studio config types still mark `mediaLibrary` as `@beta`.[^types-ml-config]

**Cost and plan.** The docs say: "This is a paid feature. This feature is available as an addon for certain Enterprise plans. Talk to sales to learn more."[^ml-intro] The pricing page lists "Media Library (add-on)" as "Not included" on Free and Growth and "Included" on Enterprise, with no price.[^pricing] There is no public price.

**Studio v6 integration.** Enable it with `mediaLibrary: { enabled: true, libraryId? }` in `sanity.config.ts`. It is added alongside the default source, and you remove `sanity-default` through `form.image.assetSources` if you want it gone.[^ml-config] With Media Library enabled, Studio 6.21.0 puts it ahead of the dataset source in the default list.[^src-config-reducer] For per-field narrowing, `options.mediaLibrary.filters` takes named GROQ filters that run against the library dataset (Studio v4.2.0 or later).[^ml-config][^types-file-options] Studio 6.21.0 also opens the federated Media Library picker by default when running inside the workbench (#15624).[^rel-6-21] Selecting a library asset links it into the project dataset as a `sanity.imageAsset` carrying a weak `media` reference. The document stores both the `asset` reference and a `media` global document reference. Writes with library references need API version 2025-02-19 or later.[^ml-link]

**Limitations and migration.**

- Existing dataset files "are not automatically copied into Media Library". The docs say only that migration tooling is coming "soon".[^ml-guide]
- `sanity media import` takes a folder or archive with a `data.ndjson` manifest, or a single URL. It does not document importing a project dataset's assets or relinking documents to them.[^ml-import]
- Collections have "no trash can or restore mechanism".[^ml-guide]
- It runs only inside Dashboard.[^ml-intro]

**For this client.** Too much product for a five-director production site with one dataset. It requires Enterprise. Today's 1,042 assets would need a manual export and relink, since none are linked yet (`defined(media)` returned 0).[^live-query] It also gives editors a separate app to learn. Its strengths are cross-project governance and rich metadata, which this client doesn't need.

## Option 2: sanity-plugin-media

**Maintenance.** Sanity maintains it. The package now lives in the `sanity-io/plugins` monorepo; version 4.3.2 moved it there with no functional changes. The original `sanity-io/sanity-plugin-media` repo (robinpyon's) is archived.[^spm-changelog][^gh-archived] npm lists `robinpyon`, `snorreeb`, `sanity-io` and `sanity-svc.npm` as maintainers.[^npm-spm]

**v6 compatibility.** Version 6.6.1 (2026-11-02) declares `sanity: ^5 || ^6.0.0-0` and React 19 as peer dependencies.[^npm-spm] Version 5.0.0 dropped CommonJS and Studio v3/v4.[^spm-changelog] Releases ship roughly weekly.[^npm-spm]

**Cost.** Open source. The pricing page lists "Media browser plugin" as included on all plans.[^pricing]

**Features.**[^spm-readme][^spm-changelog]

- A full-screen browser that also acts as an asset source for image and file fields.
- Tags and nested folders. Folders arrived in 6.1.0 as `media.folder` documents.
- Faceted search by tag, folder, usage, size, orientation and type.
- Text search over title, description and alt text.
- Bulk tagging, moving and deleting.
- Editing of the asset document's own `title`, `description`, `altText`, `originalFilename` and optional `creditLine`.
- An "Edit Media" asset source (6.1.0) for editing those details from a field.
- Optional localized asset fields.
- `excludeTags`, which hides tagged assets everywhere in the plugin.

**Per-field tag filtering.** Yes, but it is a default view, not a restriction. `mediaField({ mediaTags: [...] })`, or `options.mediaTags` together with `AutoTagInput`, pre-filters the browser to those tags. Selecting an asset also applies those tags to it.[^spm-readme] In the 6.6.1 source, `mediaTags` is applied by adding tag search facets when the browser opens.[^spm-source] Reading the code, editors can clear those facets and see everything again. I did not test this in the UI.

**Known gaps.**

- As of 6.6.1, the plugin's picker ignores a field's `accept` option (open issue #2288, filed 2026-11-03).[^spm-2288]
- It has open requests for a "Not in use" filter (#1163) and for drag-and-drop when opened from a document (#1144).[^spm-issues]
- Alt text lives on the asset, so it is shared by every use of that image. That conflicts with this repo's per-use, required `alt` fields (see Metadata).
- The dataset has no `media.tag` documents yet, so per-field filtering would first mean tagging roughly 1,000 existing assets.[^live-query]

**For this client.** Useful later as an admin-only tool for bulk renaming, metadata and cleanup. As the editor-facing picker it adds tags and folders that someone has to maintain, and it still opens on the whole library. If installed, its asset source can be filtered out of `form.image.assetSources`. The README shows that pattern.[^spm-readme]

## Option 3: Built-in sources and custom asset sources

This is what the repo already uses for project covers.

**API in v6.** An `AssetSource` has:[^types-assets]

- `name`
- `i18nKey`, or the deprecated `title`
- `component`
- `icon`
- beta extras: `Uploader`, `uploadMode: 'picker' | 'component'` and `openInSource`

`AssetSourceComponentProps` includes:[^types-assets]

- `action` (`'select' | 'upload' | 'openInSource'`)
- `assetSource`, `assetType`, `accept`, `selectedAssets` and `schemaType`
- `selectionType: 'single'`. The docs page also lists `'multiple'`, but the v6 type allows only `'single'`.
- `onSelect(AssetFromSource[])`, `onClose` and `onChangeAction`
- the beta `uploader` and `assetToOpen`

Calling `onSelect([{ kind: 'assetDocumentId', value }])` reuses an existing asset. For `file`, `base64` or `url` kinds, Studio uploads the file, reusing an existing asset document when the same file is already uploaded.[^docs-custom-sources] The props include the field's `schemaType` but not its path. A source that needs to behave differently per field should therefore be created per field, for example through a factory.[^types-assets]

**Global configuration.** `form.image.assetSources` (and `form.file.assetSources`) accepts an array, which appends to the existing sources, or a function `(prev, context) => sources`, which replaces them. This is documented and matches the 6.21.0 reducer.[^docs-custom-sources][^src-config-reducer] `form.image.directUploads: false` turns off uploads Studio-wide.[^types-config-form]

**Per-field configuration.** `options.sources` replaces the Studio list for that field. It accepts any of:[^types-file-options][^src-resolve-sources]

- `AssetSource` objects
- source names as strings, such as `'sanity-default'` or `'sanity-media-library'`. Unknown names are dropped with a console warning.
- a predicate function

**Upload-only fields.** The docs say `options.sources: []` removes Browse and makes the field "upload-only".[^docs-custom-sources] The 6.21.0 types say the same: "An empty array … disables browsing for the field while uploads keep working."[^types-file-options] The image input hides **Select** when the list is empty.[^src-image-menu]

**How uploads interact with custom sources.** Uploads ignore field-level sources. In the empty upload area and for drag-and-drop, Studio uses the Studio-level sources that can upload. If none of the field's sources can upload, it falls back to the default dataset uploader.[^src-upload-fallback] That is why the project cover, whose only source is the upload-less `projectImageSource`, still accepts new uploads.

There is one caveat. Once a field has an image, its ⋯ menu lists upload sources only from the field's own sources, with no fallback.[^src-image-menu] With `sources: []`, or with only a custom source that has no `Uploader`, that menu may not offer **Upload** to replace the image. Editors would then remove the image and upload again, or drop a new file onto the field. This comes from reading the source and should be checked in `sanity dev`. A source can upload by itself if it supplies an `Uploader` class implementing the beta `AssetSourceUploader` interface (`upload`, `abort`, `getFiles`, `subscribe`, `updateFile`, `reset`), or by setting `uploadMode: 'component'`.[^types-assets] The default dataset uploader is not exported from `sanity`, so this would be custom code.

**Scoping to the current document.** `useFormValue([])` returns the whole document being edited inside form components, and that includes asset source dialogs. `ProjectImageSource.tsx` already uses it this way.[^docs-hooks] A source can also call `useClient` and run any GROQ query, as `LocationPhotoPicker.tsx` does for reference fields.

**Other built-in controls.**

- `options.disableNew: true` hides upload and allows only existing assets.[^docs-image-type][^types-file-options]
- `options.accept` limits MIME types. Studio 6.22.0 adds a validation warning when a chosen asset doesn't match `accept` (#15673).[^rel-6-22]

**Cost and fit.** Free, first-party and stable apart from the beta upload hooks. The repo already uses this approach. It is the only option that actually limits what an editor sees for a given field.

## Metadata patterns

**Alt text.** `sanity.imageAsset` has built-in `title`, `description`, `altText`, `label` and `creditLine` fields.[^gh-imageasset][^types-assets] The default Studio image input does not edit them. In the 6.21.0 bundle they appear only in the built-in schema and in upsell panels.[^src-image-menu] Asset-level alt text is shared by every document that uses the image. A field-level `alt` sits next to the `asset` reference and can describe the image in its context. This repo already uses field-level `alt` everywhere, with required validation, and should keep it.

AI Assist can generate a description into a field through `options.aiAssist.imageDescriptionField: 'alt'`. The docs say AI Assist is "currently available for all projects on the Growth plan and up". `@sanity/assist` 6.2.6 supports `sanity ^5 || ^6`.[^docs-assist][^npm-assist]

**Hotspot and crop.** `options.hotspot: true` or `{ previews: [{ title, aspectRatio }] }`. "The hotspot data is stored on the image field", so the same asset can be cropped differently in each place it is used.[^docs-image-type]

**Extracted metadata.**

- `dimensions`, `hasAlpha` and `isOpaque` are always present.
- `lqip`, `blurHash`, `thumbHash` and `palette` are extracted by default.
- `image` (EXIF tags), `exif` and `location` are opt-in through `options.metadata`, because they can expose private details.
- Adding options later does not backfill images that are already uploaded.[^docs-image-metadata][^docs-image-type]

`storeOriginalFilename` defaults to `true`, and the docs warn that filenames can reveal sensitive information.[^docs-image-type]

## Asset reuse and cleanup

**Finding unused assets.** Sanity's "Delete unused assets" recipe runs `*[_type in ["sanity.imageAsset","sanity.fileAsset"]]{_id, "refs": count(*[references(^._id)])}[refs == 0]._id` through `sanity exec … --with-user-token`. It deletes the results in one transaction and recommends exporting the dataset first.[^recipe] The CLI has no dedicated "unused assets" command. Use `sanity dataset export` for the backup.[^docs-cli-dataset] Studio's default asset browser also has **Show usage** and **Delete** item menus for one-off checks.[^gh-i18n]

**Risks.**

- **Drafts and release versions.** The recipe pins `apiVersion: '2024-01-01'`, which defaults to the `raw` perspective. That includes drafts and versions, so assets used only by drafts are counted as used. From API 2025-02-19 the default perspective is `published`.[^docs-perspectives] With a newer API version and no `perspective: 'raw'`, an asset referenced only by an unpublished draft would look unused.
- **Strong references.** Content Lake refuses to delete an asset that still has strong references, and the error lists the referencing documents. Deleted files may stay in the CDN cache for a while.[^docs-manage-assets] I could not confirm whether references held only in drafts block deletion, so don't rely on that as a safety net.
- **History.** Review Changes history is kept for 3 days on Free, 90 days on Growth and 365 days on Enterprise.[^pricing] Restoring an old revision that pointed at a deleted asset would leave a broken reference. This is an inference; the docs don't describe it.
- **Other datasets.** Assets are documents in one dataset, so a query sees only that dataset. This project has a single dataset, `production`.[^cli-datasets] Media Library-linked assets add a cross-library dimension.[^ml-link]

Cleanup is low priority here: only one image asset currently has no published reference.[^live-query]

## Other first-party options

- **Images as documents.** Reference fields to documents that own the image, as the homepage already does with Location documents through `LocationPhotoPicker`. Reference `options.filter` and `disableNew` give a strict, searchable, scoped picker with metadata in one place. This suits curated sets.
- **Federated asset sources.** `federatedAssetSources` (beta) turns workbench-brokered organization app views into asset sources. It only applies when the Studio runs inside the workbench.[^types-config-ml]
- **Studio-wide removal of the default browser.** `form.image.assetSources: (prev) => prev.filter((s) => s.name !== 'sanity-default')` makes every field without its own `sources` upload-only.[^docs-custom-sources][^ml-config] Explicit per-field options are clearer for this repo.

## Comparison

|                                  | Media Library                           | sanity-plugin-media                 | Built-in + custom sources                  |
| -------------------------------- | --------------------------------------- | ----------------------------------- | ------------------------------------------ |
| Cost / plan                      | Enterprise add-on, price unpublished    | Free, all plans                     | Free, all plans                            |
| Studio v6                        | Yes, config marked beta                 | Yes, peer `^5 \|\| ^6` (6.6.1)      | Yes, core API (upload hooks beta)          |
| Hides unrelated images per field | GROQ filters on library aspects         | Tag pre-filter the editor can clear | Yes, exactly what the source returns       |
| Upload-only fields               | Not its purpose                         | No                                  | `sources: []`                              |
| Organization tools               | Aspects, folders, collections, versions | Tags, folders, facets, bulk edit    | None beyond Show usage / Delete            |
| Alt text model                   | Library metadata                        | Asset `altText` (shared)            | Field `alt` (per use), as today            |
| Existing 1,042 assets            | Not migrated automatically              | Usable, but untagged                | Usable as-is                               |
| Editor learning curve            | New Dashboard app                       | New tool and tagging habit          | None; fewer buttons                        |
| Work for this repo               | Sales, config, migration                | Install, tag backfill               | Schema options plus one generalized source |

## Recommendation for this repo

Use Option 3. These changes are described here, not made.

**`studio/schemaTypes/director.ts`**

- Add `sources: []` to `portrait`.
- Add `sources: []` to the film `coverImage` inside the films array. A director-scoped source could replace it later if editors want to reuse stills.

**Other per-document photographs.** Add `sources: []` to each of these:

- `studio/schemaTypes/client.ts`: `logo`
- `studio/schemaTypes/location.ts`: `image`
- `studio/schemaTypes/project.ts`: the `projectGalleryImage` member in `gallery`
- `studio/schemaTypes/websiteSettings.ts`: `logo`
- `studio/schemaTypes/homePage.ts`: the shared `imageField` helper, which covers the opening photograph, `islandsImage` and `worldImage`

**`studio/schemaTypes/project.ts` cover.** Keep `coverImage` on `sources: [projectImageSource]`.

**`studio/schemaTypes/aboutPage.ts`**

- Add `sources: []` to section `image` and to `behindScenesImage`.
- Give `openingImage` a document-scoped source that offers the page's production photographs. This matches its "Leave empty to use the first behind-the-scenes photograph" behavior.

**`studio/schemaTypes/seo.ts` `sharingImage`.** This is used by `aboutPage.ts`, `director.ts`, `directorsPage.ts`, `homePage.ts`, `incentivesPage.ts`, `locationsPage.ts`, `project.ts`, `servicesPage.ts` and `workPage.ts`. Give it an "Images on this page" source that walks the current document from `useFormValue([])` and offers each distinct image asset already used there. It returns `kind: 'assetDocumentId'`, so nothing is duplicated.

**`studio/schemaTypes/websiteSettings.ts` `sharingImage`.** Either `sources: []`, or a source that offers the Home page opening photograph, since that is the documented fallback.

**`studio/components/ProjectImageSource.tsx` and `studio/projectImages.ts`.** Generalize these into a small factory, for example `documentImageSource({ name, title, intro, choices(document) })`. Project, About and the SEO field can then share one dialog. Keep the existing empty-state copy explaining how to upload instead. Extend `projectImages.test.ts`, or add a sibling test, for the generic collector: deduplication and missing assets.

**Replace-by-upload.** In `sanity dev`, check whether a filled upload-only or custom-source field still offers **Upload** in its ⋯ menu. If it doesn't, either accept "Remove, then upload" plus drag-and-drop and say so in field descriptions and `studio/components/StudioGuide.tsx`, or give the shared source an `Uploader`. The `Uploader` is beta API.

**`studio/sanity.config.ts`.** No change needed. Leave the default source registered so the Location picker query and any field that names `'sanity-default'` keep working.

**Metadata.** Keep field-level required `alt` and the existing `hotspot` settings. Leave `options.metadata` at the default and don't opt into `exif` or `location`. Consider `storeOriginalFilename: false` if client filenames could be sensitive.

**Cleanup.** If wanted later, add a report-only script under `studio/scripts/` that lists unreferenced assets with `perspective: 'raw'`. Review its output, export the dataset, then delete.

## Open questions and unverified items

- **Plan and Media Library cost.** I did not check which Sanity plan project `youin7wv` is on. Media Library pricing is not published ("Talk to sales"). I could not see whether a library is provisioned for the organization.
- **Media Library status.** No current page I found says whether it is GA or beta. The config types are marked `@beta`.
- **Filled-state Upload with `sources: []`.** Whether the ⋯ menu still offers **Upload** is inferred from 6.21.0 source and not tested in the UI. The 6.22.0 release notes mention no change here.
- **sanity-plugin-media tag filter.** That `mediaTags` can be cleared by editors is inferred from 6.6.1 source.
- **Draft-only references.** Whether references held only in drafts block asset deletion was not confirmed.
- **Draft data in the counts.** The dataset counts come from a public, published-perspective query, so drafts and release versions were not counted.
- **Media Library migration.** Tooling for moving existing dataset assets into Media Library is announced only as coming "soon".

[^npm-sanity]: npm registry, `sanity` dist-tags and publish times: <https://registry.npmjs.org/sanity>

[^rel-6-22]: Sanity Studio v6.22.0 release notes: <https://github.com/sanity-io/sanity/releases/tag/v6.22.0>

[^rel-6-21]: Sanity Studio v6.21.0 release notes: <https://github.com/sanity-io/sanity/releases/tag/v6.21.0>

[^src-default-query]: Default dataset asset browser query (`buildQuery`, 200 per page, `accept` filter) in `sanity` 6.21.0, source dir <https://github.com/sanity-io/sanity/tree/main/packages/sanity/src/core/form/studio/assetSourceDataset/shared> (see `SelectAssetsDialog.tsx`).

[^live-query]: Read-only GROQ against `https://youin7wv.api.sanity.io/v2025-02-19/data/query/production` (published perspective), run 2026-11-04.

[^ml-intro]: Media Library introduction: <https://www.sanity.io/docs/media-library/introduction>

[^ml-link]: Link Media Library assets: <https://www.sanity.io/docs/media-library/link-media-assets>

[^ml-changelog]: Media Library changelog: <https://www.sanity.io/docs/changelog?product=5dcd7e35-ecbf-4545-b3da-3bd27aff8a6d>

[^ml-config]: Configure Studio and CLI for Media Library: <https://www.sanity.io/docs/media-library/configure-library>

[^ml-guide]: Media Library user guide, "Meet the library": <https://www.sanity.io/docs/user-guides/interface>

[^ml-import]: Importing assets into Media Library: <https://www.sanity.io/docs/media-library/importing-assets>

[^pricing]: Sanity pricing page (feature table: Media, Review Changes): <https://www.sanity.io/pricing>

[^types-ml-config]: `MediaLibraryConfig` (`@beta`) in `sanity` 6.21.0 type definitions; source <https://github.com/sanity-io/sanity/blob/main/packages/sanity/src/core/config/types.ts>

[^types-config-ml]: `FederatedAssetSourcesConfig` (`@beta`) in the same file: <https://github.com/sanity-io/sanity/blob/main/packages/sanity/src/core/config/types.ts>

[^types-config-form]: `form.image.assetSources` / `directUploads` in `SanityFormConfig`, same file: <https://github.com/sanity-io/sanity/blob/main/packages/sanity/src/core/config/types.ts>

[^src-config-reducer]: `imageAssetSourceResolver` (array appends, function replaces) and default source order: <https://github.com/sanity-io/sanity/blob/main/packages/sanity/src/core/config/configPropertyReducers.ts>, <https://github.com/sanity-io/sanity/blob/main/packages/sanity/src/core/config/prepareConfig.tsx>

[^types-file-options]: `FileOptions` (`sources`, `mediaLibrary`, `disableNew`) and `SchemaAssetSources` docs in `@sanity/types` 6.21.0: <https://github.com/sanity-io/sanity/blob/main/packages/@sanity/types/src/schema/definition/type/file.ts>

[^types-assets]: `Asset`, `ImageAsset`, `AssetSource`, `AssetSourceComponentProps`, `AssetSourceUploader` in `@sanity/types` 6.21.0: <https://github.com/sanity-io/sanity/blob/main/packages/@sanity/types/src/assets/types.ts>

[^src-resolve-sources]: `resolveSchemaAssetSources`: <https://github.com/sanity-io/sanity/blob/main/packages/sanity/src/core/form/inputs/files/common/resolveSchemaAssetSources.ts>

[^src-image-menu]: Image input asset menu (browse hidden for empty sources, upload items from field sources only): <https://github.com/sanity-io/sanity/blob/main/packages/sanity/src/core/form/inputs/files/ImageInput/ImageInputAssetMenu.tsx>

[^src-upload-fallback]: Upload fallback to the dataset source: <https://github.com/sanity-io/sanity/blob/main/packages/sanity/src/core/form/inputs/files/common/UploadPlaceholder.tsx>, <https://github.com/sanity-io/sanity/blob/main/packages/sanity/src/core/form/studio/uploads/resolveUploadAssetSources.ts>

[^docs-custom-sources]: Custom asset sources: <https://www.sanity.io/docs/studio/custom-asset-sources>

[^docs-hooks]: Studio React hooks (`useFormValue`): <https://www.sanity.io/docs/studio/studio-react-hooks>

[^docs-image-type]: Image schema type: <https://www.sanity.io/docs/studio/image-type>

[^docs-image-metadata]: Image metadata: <https://www.sanity.io/docs/apis-and-sdks/image-metadata>

[^gh-imageasset]: Built-in `sanity.imageAsset` schema: <https://github.com/sanity-io/sanity/blob/main/packages/@sanity/schema/src/sanity/builtinTypes/imageAsset.ts>

[^docs-assist]: Install and configure AI Assist: <https://www.sanity.io/docs/studio/install-and-configure-sanity-ai-assist>

[^npm-assist]: npm registry, `@sanity/assist` latest: <https://registry.npmjs.org/@sanity/assist/latest>

[^npm-spm]: npm registry, `sanity-plugin-media` (6.6.1, peer dependencies, maintainers, release dates): <https://registry.npmjs.org/sanity-plugin-media>

[^spm-changelog]: sanity-plugin-media changelog: <https://github.com/sanity-io/plugins/blob/main/plugins/sanity-plugin-media/CHANGELOG.md>

[^spm-readme]: sanity-plugin-media README: <https://github.com/sanity-io/plugins/tree/main/plugins/sanity-plugin-media#readme>

[^spm-source]: `useBrowserInit` / `getMediaTagNames` in the published 6.6.1 `dist/index.js`: <https://registry.npmjs.org/sanity-plugin-media/-/sanity-plugin-media-6.6.1.tgz>

[^spm-2288]: Issue #2288, "respect fields 'accept' option in the asset source": <https://github.com/sanity-io/plugins/issues/2288>

[^spm-issues]: Open issues #1163 and #1144: <https://github.com/sanity-io/plugins/issues/1163>, <https://github.com/sanity-io/plugins/issues/1144>

[^gh-archived]: Archived original repository: <https://github.com/sanity-io/sanity-plugin-media>

[^recipe]: Delete unused assets recipe: <https://www.sanity.io/recipes/delete-unused-assets-2ef651b5>

[^docs-cli-dataset]: CLI dataset commands: <https://www.sanity.io/docs/cli-reference/dataset>

[^gh-i18n]: Studio strings "Show usage" and "Delete" for the asset list: <https://github.com/sanity-io/sanity/blob/main/packages/sanity/src/core/i18n/bundles/studio.ts>

[^docs-perspectives]: Perspectives: <https://www.sanity.io/docs/content-lake/perspectives>

[^docs-manage-assets]: Upload, query, and delete assets: <https://www.sanity.io/docs/content-lake/manage-assets>

[^cli-datasets]: `sanity dataset list` run in `studio/` on 2026-11-04, which printed only `production`.
