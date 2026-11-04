# Rock Productions Studio

Standalone Sanity Studio for project `youin7wv`, dataset `production`. Studio is deployed separately from the Astro website to a Sanity-hosted address.

Studio: <https://rock-productions.sanity.studio/>.

Use `vp install` at the repository root to install both workspace packages. Formatting and linting use the shared Vite+ configuration.

From the repository root, run `vp run studio:dev`, `vp run studio:check`, `vp run studio:build`, or `vp run studio:deploy`. Deployment uses your locally authenticated Sanity account; run `vp exec --filter @rock-productions/studio sanity login` if login is needed.

## Client navigation

The default **Start here** tool introduces the Studio and links to common tasks. Both it and **Website** share a persistent desktop sidebar and a **Website menu** dialog on smaller screens. The current area is highlighted, and Home page sections expand when browsing that area. Labels, icons, grouping, and destinations come from `navigation.ts`, with these areas:

- **Home page**: opening introduction, client logos, selected work, Why Malta, featured locations, production services, and contact invitation, in website order.
- **About**: company story, Malta, sustainability, and an ordered behind-the-scenes photo gallery.
- **Services**: the Services page's approach copy, detailed ordered service list, and optional search/sharing overrides.
- **Incentives**: TV and film production incentives, with rich-text copy and an enquiry link.
- **Projects**, **Locations**, **Clients**, and **Directors**: reusable content libraries.
- **Contact details** and **Website settings**: shared website information.
- **Help & guidance**: plain-language orientation and an introduction to the future draft/publish workflow.

**About**, **Services**, **Incentives**, **Projects**, **Locations**, **Clients**, **Directors**, **Contact details**, and **Website settings** are working document editors. Other destinations display navigation guidance. The homepage, Work listing, and project detail pages read published content when the website is built; the remaining page editors still need frontend routes. Publishing does not automatically deploy the website. Vision is not exposed in the client navigation.

Navigation labels and stable URL IDs live in `navigation.ts`; `components/WebsiteTool.tsx` resolves the guide routes registered in `sanity.config.ts`. Guide destinations use `/website/<section>`, with home page sections at `/website/home-page/<section>`. Unknown destinations show a recovery link. Native editors are registered in `documentEditors.ts`; `editorStructure.ts` supplies the same sidebar destinations through Sanity's standard list and document panes, which support nested field editing. The bare `/contact-details` and `/website-settings` routes select their document automatically; `/clients` opens the client library. The former `/website/<editor>` guide URLs redirect to the editor. The native tool tabs are hidden to avoid duplicate navigation entries. Custom components use Sanity UI's existing theme and responsive primitives, without importing the Astro website styles or adding another token system.

## Search & sharing

Every page editor, project, and director has a **Search & sharing** tab built by `schemaTypes/seo.ts`. The **Locations page** and **Directors page** editors (`locationsPage` and `directorsPage` singletons) hold only these fields, because their content comes from the libraries. Field names are read by the website, so keep them stable:

- `searchTitle` and `searchDescription`: optional. A live preview above the title shows the search result the website will produce, including automatic suggestions when a field is blank. Lengths over 60 and 160 characters are warnings, not publishing blocks.
- `sharingImage`: optional, with a required description when an image is present and a 1200:630 crop preview.
- `hideFromSearch`: adds `noindex` to the page and leaves it out of `/sitemap.xml`.

Blank fields fall back in this order: the page's own name and copy (for example a project's description), then **Website settings → Search & sharing** defaults. Sharing images fall back to the project cover or director portrait, then the default sharing image, then the Home page's opening photograph. The rules live in `src/lib/searchText.ts`, which both the website and the Studio preview import. **Website settings → Hide the whole website from search engines** marks every page `noindex` and empties the sitemap, for example before launch.

Canonical links, `og:url`, and the sitemap use Vercel's production domain (`VERCEL_PROJECT_PRODUCTION_URL`), which switches to a custom domain once one is attached; local builds use `rock-productions.vercel.app`.

## About

Open **About** below Home page in the sidebar, from the Start here shortcut, or at `/about-page`. `/website/about-page` redirects to the same editor. The `aboutPage` singleton uses the fixed document ID `aboutPage` and the first-class singleton registry. The shared editor configuration prevents duplicate and delete actions. Native drafts, validation, and publishing work as for Services.

- **About Rock**: page title, an optional **Opening photograph** shown large below the title (with description and caption; when empty, the first behind-the-scenes photograph is used), and ordered embedded `aboutSection` objects. Each has a heading and plain-text body, with an optional image and section link. Separate paragraphs with a blank line. Images require descriptions when an asset is present, support crop/hotspot editing, and can link to an external website. Preserve complete logos and charts when cropping. The Malta section includes the contact invitation; Sustainability's logo links to Green the Bid.
- **Behind the scenes**: gallery heading, introduction, and an ordered array of `behindScenesImage` images. Photographs require assets and image descriptions; captions are optional. Native controls support adding, removing, reordering, cropping, and hotspots. These images belong to this page and are not separate project documents.
- **Search & sharing**: the shared search fields described in [Search & sharing](#search--sharing).

`imports/about.json` captures the seven sections from <https://rockproductionsmalta.com/aboutus.html>, the IQ logo, full-size weather chart, Green the Bid logo and link, contact invitation, gallery heading/introduction, and all 30 original gallery photos in source order. It retains the original copy, including historical claims, and adds image descriptions after visual inspection. Original full-size gallery links are used instead of the cropped 600×400 thumbnails. The old site's shared header, footer, and social feeds remain outside the page model.

Preview the import:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importAbout.ts --with-user-token
```

Apply it:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importAbout.ts --with-user-token -- --apply
```

The importer validates the fixture, source URLs, and target project/dataset, rejects unexpected About identities, and preserves any existing published page or draft. It downloads all 33 images before uploading, retains asset source provenance, generates array keys, and creates the registered singleton with `createIfNotExists`. It rechecks for existing content after uploads and verifies every imported field, image reference, and asset dimension. Rerunning a completed import makes no document changes. Publishing stores the content in Sanity; the Astro About route and frontend connection are separate work.

## Services

Open **Services** below Home page in the sidebar, from the Start here shortcut, or at `/services-page`. `/website/services-page` redirects to the same editor. The `pages` registry in `navigation.ts` supplies page destinations to both the guide sidebar and native Structure tools. The Services page uses the stable navigation ID `services-page`, distinct from the existing home page subsection at `/website/home-page/services`.

This is one `servicesPage` singleton, with fixed document ID `servicesPage`, registered through Sanity's first-class singleton API. New and duplicate page actions are hidden automatically; the existing singleton action resolver also hides Delete. Edits use native drafts, validation, and publishing. It has three tabs:

- **Our approach**: page title, approach heading, and plain-text introduction. Separate paragraphs with a blank line.
- **Our services**: heading, introduction, and an ordered array of embedded `serviceItem` objects, each with a required nonblank name. Open an item to rename it; use native drag, add, and remove controls to maintain the list. At least one service is required. These are not independent service documents.
- **Search & sharing**: the shared search fields described in [Search & sharing](#search--sharing). The `/services/` route renders them through the shared layout, and `/services.html` redirects to it.

The four home page service summaries remain separate editorial content under **Home page → Production services**, which is still a navigation preview. The header, footer, and contact information belong to their existing shared settings and are not duplicated in this page.

`imports/services.json` captures the current copy from <https://rockproductionsmalta.com/services.html>: both approach paragraphs, both section headings, the service introduction, all 28 service names in their original order, and the original search title. The old site's automatically truncated sharing excerpt and shared logo are not imported as page overrides. Schema initial values supply only the page title and headings when opening a missing singleton; the import seeds the full content.

Preview the import from the repository root:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importServices.ts --with-user-token
```

Apply it:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importServices.ts --with-user-token -- --apply
```

The importer validates the source and target project/dataset, rejects unexpected IDs or document types, and uses `createIfNotExists` for the registered fixed ID. If a published version or draft already exists, it leaves both untouched. It generates array keys and checks the imported approach copy and service list against the fixture. Rerunning creates no additional document and never resets editorial changes. The Astro Services page reads published content at build time; publish edits, then rebuild and deploy the website. The main menu now uses the Services page destination, available in Website settings → Menus & footer. To update existing published and draft menus, preview with `vp exec --filter @rock-productions/studio sanity exec scripts/seedServicesNavigation.ts --with-user-token`; append `-- --apply` to apply. The script preserves labels, keys, order, and other settings, checks revisions, and backs up the previous menus to `/tmp/rock-services-navigation-before.json`.

## Incentives

Open **Incentives** below Services in the sidebar, from Start here, or at `/incentives-page`. `/website/incentives-page` redirects to the same editor. The `incentivesPage` singleton has fixed document ID `incentivesPage`, uses the first-class singleton registry, and shares the existing protections against duplication and deletion.

- **Incentives**: page title, heading, and a `body` Portable Text field with paragraphs, bold/italic emphasis, and HTTP/HTTPS link annotations. The body must contain nonblank text. Link destinations are required. The rebate, eligible expenditure, caps, unscripted TV information, and contact invitation remain editorial copy, so they can be updated together as schemes change.
- **Search & sharing**: the shared search fields described in [Search & sharing](#search--sharing).

`imports/incentives.json` captures the heading, five paragraphs, six bold spans, and search title from <https://rockproductionsmalta.com/incentives.html>. The source page has no content images. Copy and paragraph order are retained, including the original nonbreaking spaces and typographic ligatures. Its contact link incorrectly targets Rock Productions Sicily; the imported annotation targets `https://rockproductionsmalta.com/contactrock.html`, and `originalContactUrl` in the fixture records the source destination. This imports the supplied copy without independently updating or verifying incentive scheme terms.

Preview the import:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importIncentives.ts --with-user-token
```

Apply it:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importIncentives.ts --with-user-token -- --apply
```

The importer validates the source and target project/dataset, rejects unexpected document identities, and preserves any published page or draft. It generates Portable Text block/span/annotation keys, maintains bold marks and linked spans, creates the registered singleton with `createIfNotExists`, and verifies every saved content field. Rerunning a completed import makes no document changes. The original contact URL is import provenance only and is not written to the page. The Astro `/incentives/` page renders published content, preserving rich-text emphasis and links; `/incentives.html` redirects to it. The main menu links to Incentives after Services. Publish content edits, then rebuild and deploy the website. To update existing published and draft menus, preview with `vp exec --filter @rock-productions/studio sanity exec scripts/seedIncentivesNavigation.ts --with-user-token`; append `-- --apply` to apply. The script preserves other entries, guards revisions, and backs up the previous menus to `/tmp/rock-incentives-navigation-before.json`.

## Locations

Open **Locations** from the sidebar, Start here, or `/locations`. `/website/locations` redirects to the library. Each entry is an ordinary `location` document with a generated ID and native create, draft, publish, duplicate, and delete controls. The list shows photograph thumbnails, names, and descriptions and defaults to original listing order, then name. An alphabetical ordering is also available.

A record has a required name and photograph, required image description, optional caption and photo credit, optional location description, editable categories, optional scouting keywords, and an optional positive integer listing order. Photographs support crop and hotspot editing. Scouting keywords add confirmed visual details directors may search for, such as rooftop, limestone, modern, or period. Names, descriptions, captions, and category labels are already searchable. The category choices re-exported by `locationCategories.ts` from `src/lib/locationCategories.ts` are a small shared vocabulary: coast/beaches, towns/streets, countryside, architecture/heritage, interiors, pools/terraces, harbours/boats, and transport/industry. Multiple categories can apply to one photograph. The source gallery has no category labels; the imported categories are editorial classifications based on visual review.

`imports/locations.json` captures all 177 full-size image links from <https://rockproductionsmalta.com/locationsrock.html> and their original sequence. The page is a flat gallery with no captions, descriptions, or linked place detail pages, so each gallery entry is retained as one location photograph record. Images are not combined into inferred places or discarded because they show a similar setting. Names use place information in original filenames where available, otherwise descriptive labels. Accessible descriptions and categories were added after reviewing all photographs. Credits are included where explicitly identified in source filenames; original files and source provenance are retained. The imported photographs do not imply current site access or availability.

Preview the import:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importLocations.ts --with-user-token
```

Apply it:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importLocations.ts --with-user-token -- --apply
```

The importer validates the source page, unique original URLs, descriptions, categories, and gallery order and checks the target project/dataset. It matches existing records and drafts by canonical original image URL, preserving editorial renames, descriptions, crops, and categories. Ambiguous identities, missing assets, or incomplete existing records stop the import without overwriting content. Distinct photographs can share an editorial name.

All pending full-size images are downloaded and verified before any upload. A temporary download cache at `os.tmpdir()/rock-location-import-cache` records URL, media type, and SHA-256 digest, allowing interrupted runs to reuse verified files. Requests encode Unicode filenames, retry transient failures, and use bounded concurrency. Uploaded assets retain original filenames and source provenance, and Sanity deduplicates identical bytes. After uploads, the importer rechecks existing records, then creates all still-missing documents together in one transaction with generated IDs. It verifies each source identity, image reference, dimensions, and newly imported content. Rerunning a completed import creates zero records and leaves published content and drafts untouched; do not run two copies of the importer concurrently.

The Astro `/locations/` page reads published photographs from this library at build time, including crop/hotspot metadata, descriptions, categories, credits, and scouting keywords. The homepage's featured locations reference the same records. Search matches all entered words; multiple selected types are alternatives. The gallery preserves natural image proportions, animates filter changes, and respects reduced motion. Individual photographs have shareable document-ID links and enquiry references, even when their names or listing order change. Publish content edits, then open Website updates and choose Rebuild website when ready; see [website updates](../documentation/publishing.md). New navigation destinations can be edited under Website settings → Menus & footer → A page on this website → Locations.

Choose homepage carousel photographs in **Home page → Featured locations → Photograph for each category**. Each of the eight categories shows a large preview of the photograph the carousel will use. **Choose photograph** opens a visual gallery containing only published photographs assigned to that category. Search by name, description, or scouting keywords; click a photograph to enlarge it, then **Use this photograph** to select it. **Cancel** leaves the selection unchanged. **Use automatic selection** removes an override and previews the automatic choice, using the same selection rules as the website. Automatic previews update when another category changes. Categories without usable photography are omitted. Published choices take precedence over automatic selections, including when a client intentionally chooses the same photograph for multiple categories. Edit photos, crops, and descriptions in Locations; publish those changes before choosing them here. Homepage choices save as drafts: publish the homepage, then rebuild the website through Website updates. Captions use the shared category names, and cards link to the matching library filter. Edit text summaries separately under **Text highlights below the carousel**. The previous two-photo selection is retained as hidden, read-only legacy data.

## Clients

The Clients library uses ordinary `client` documents with Sanity-generated IDs. Open **Clients** from the sidebar, the Start here shortcut, or `/clients`. Drag clients into ticker order using the same ordering plugin as Projects. The list shows client names with logo thumbnails. Create a client with the native create action; edit, draft, publish, duplicate, and delete use Sanity's standard document controls. Shared settings retain their separate delete protection.

Each client requires a public **Client name**, a **Client logo** asset, and an **Image description** within the logo field. Names and descriptions cannot contain only whitespace. The logo accepts SVG, PNG, JPEG, and WebP; use complete artwork with its original proportions. The image description should identify the client for someone who cannot see the logo.

The homepage ticker reads all published clients with valid logos, ordered by `orderRank`, then name and document ID. New clients start at the end. Dragging changes the shared ticker order immediately in Sanity; rebuild the website to show that order publicly. Client content edits still use drafts and publishing. The existing `/website/clients` link redirects to the library.

`imports/clientOrder.json` records the initial editorial sequence: globally familiar consumer brands first, followed by other consumer brands, publishers and TV titles, then specialist agencies and production companies. This is an approximate recognition order rather than a financial ranking. It leads with Coca-Cola, Visa, H&M, Emirates, Pizza Hut, and Ralph Lauren. Interbrand's [Best Global Brands](https://interbrand.com/best-global-brands/global/) and Emirates' [YouGov recognition](https://www.emirates.com/media-centre/emirates-recognised-as-2025s-most-recommended-global-brand-by-yougov/) informed the leading brands; the complete sequence is an editorial judgment.

Preview this sequence with `vp exec --filter @rock-productions/studio sanity exec scripts/seedClientOrder.ts --with-user-token`; append `-- --apply` to save it. The script checks the dataset, requires an exact match to the listed client identities, handles published records and drafts, backs up affected documents in a unique temporary directory, and patches only `orderRank` in one revision-guarded transaction. It verifies every changed rank and that all other client content is unchanged. Rerunning after manual reordering restores this initial sequence, so use Studio for subsequent editorial adjustments.

### Importing the existing clients

`imports/clients.json` captures the 75 unique entries shared by the previous website's home page and <https://rockproductionsmalta.com/clients.html>, including their original names, image descriptions, and full-size logo URLs. The importer uploads the actual logo files to Sanity and creates published `client` records with generated document IDs. It preserves a hidden, read-only `sourceUrl` for future matching.

From the repository root, preview the import with:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importClients.ts --with-user-token
```

Apply it with:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importClients.ts --with-user-token -- --apply
```

The script uses the authenticated Sanity CLI account and checks that it targets project `youin7wv`, dataset `production`. It matches existing drafts and published records by original logo URL or normalized client name, skips complete matches, and stops on ambiguous or incomplete matches without overwriting editor content. Every new logo is downloaded before any upload; new documents are then committed in one transaction. A final query verifies that each source entry has one client identity, a logo asset with dimensions, and an image description. Re-running a completed import creates no additional client records. Asset uploads use Sanity's content deduplication, so retrying after an interrupted upload can reuse the same assets.

## Directors

Open **Directors** from the sidebar, Start here shortcuts, or `/directors`. The `/website/directors` guide URL also redirects to the editor. Each profile is an ordinary `director` document with a generated ID and standard draft, publish, duplicate, and delete controls.

The **Profile** group contains the director's name, stable URL name, nationality, role, portrait with hotspot/crop controls and required image description, and optional positive integer listing order. The list defaults to listing order, then name, preserving the original website roster. Unnumbered profiles follow numbered profiles. An alphabetical sort is also available. **Biography & work** contains a plain-text biography with paragraph breaks and an ordered array of film/showreel titles, HTTPS Vimeo or YouTube video links, and cover images. Videos stay on their streaming service; no video files are uploaded to Sanity.

Each film's **Cover image** accepts JPEG, PNG, and WebP and has crop/hotspot controls with a **Film cover (16:9)** preview. Use the crop rectangle to exclude baked-in black bars, then position and resize the hotspot over the subject to protect it when generating a 16:9 cover. This is a framing preview, not a locked crop ratio. The original asset is preserved; crop/hotspot settings belong to the image on that film. A missing cover is a warning so an unavailable historic thumbnail does not block the director's other edits; an uploaded cover requires an image description. Film rows show cover thumbnails.

The future frontend must request a 16:9 image using the complete `coverImage` object, including `asset`, `crop`, and `hotspot`, so the Sanity image URL builder can respect the editor's framing. For example, request a width of 960 and height of 540 with `fit('crop')`, then render through Astro's `Image` component with the saved description. CSS `object-fit` alone does not apply Sanity crop/hotspot metadata. The Astro frontend now applies this framing to every film cover. `/directors/` lists published profiles in editorial order; `/directors/<slug>/` shows each biography and film library. Film players load only after selecting a cover, and ordinary external video links remain available without JavaScript. The original roster and profile `.html` URLs redirect to these local pages.

Directors is linked after Incentives in the website menu. To seed missing profile URL names and update existing published/draft menus, preview with `vp exec --filter @rock-productions/studio sanity exec scripts/seedDirectorsPage.ts --with-user-token`; append `-- --apply` to apply. This setup preserves existing URL names and content, checks revisions and collisions, and backs up affected fields to `/tmp/rock-directors-page-before.json`. Publish later edits, then rebuild and deploy the website.

`imports/directors.json` captures the five profiles from <https://rockproductionsmalta.com/directorsrock.html> and their linked detail pages, including full-size portraits, nationalities, Lara Olbeter's Director/DOP role, biographies, and 108 titled video links in their source order. The source text is retained as supplied, including historical biographical statements. Importing does not verify whether each third-party video is still playable.

Preview the import from the repository root:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importDirectors.ts --with-user-token
```

Apply it:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importDirectors.ts --with-user-token -- --apply
```

The importer checks the project and dataset, validates the source content and video URLs, downloads every pending portrait before uploads, and creates published profiles in one transaction. It matches existing drafts and published records using the hidden, read-only original profile URL or normalized name. Complete matches are skipped; ambiguous or incomplete matches stop the import without replacing editor content. Portrait assets retain their source provenance. Re-running a completed import creates no additional profiles. Publishing these records does not change the Astro website.

### Importing film covers

The same fixture records each film's original thumbnail URL as `sourceCoverUrl` and its usable image URL as `coverUrl`. All 108 films now have cover sources. The initial import recovered 98 images, including one placeholder resolved through Vimeo's public oEmbed metadata. Browsing the eight remaining Lara Olbeter Vimeo pages exposed their original public poster URLs even though playback and oEmbed were unavailable. The two Rebecca Cremona covers were recovered from [Shadeena's original production portfolio](https://www.productionparadise.com/spotlight/commercial-production-and-post-production-908/shadeena-27957), where the video embeds match the original Vimeo IDs: `43351277` (V18 Immagina) and `32132954` (Gaba Group). V18 uses the producer's 900×506 published film still; Gaba's surviving poster is 326×180. `coverSourcePage` records these recovery pages. These are original published covers/stills, not frames captured from playback: the eight Lara links displayed Vimeo's unavailable notice, and both Rebecca links returned a missing-page message during the browser review.

After importing director profiles, preview the cover import:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importDirectorCovers.ts --with-user-token
```

Apply it:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importDirectorCovers.ts --with-user-token -- --apply
```

This fills missing covers on matching films in published profiles and any drafts, using the film URL for source matching and the existing array key for updates. It leaves existing cover assets, descriptions, crops, hotspots, partial image edits, film order, titles, and changed/added/removed films alone. Source placeholders are excluded. It downloads all pending files before uploading, retains source provenance on assets, and commits narrow image-field patches in one transaction guarded by each document's revision. If an editor changes a document during uploads, the transaction aborts; rerun to build a fresh plan. A rerun after success adds zero covers. The initial profile importer writes only the title and video URL into each reel; source thumbnail URLs remain import metadata in the fixture.

## Projects

Open **Projects** in the library sidebar or at `/projects/projects`. `/website/projects` redirects to the same native editor. Each campaign is an independent `project` document with a Sanity-generated ID. **All projects · drag to reorder** controls the shared portfolio sequence using Sanity's orderable document list. Its drag handles also support Space, arrow keys, Space to drop, and Escape to cancel. **Motion** and **Photo** provide filtered native editing lists; use All projects to change ordering. Titles, URL names, and covers distinguish campaigns with identical names.

- **Project details**: title, unique URL name, original production type, Motion/Photo categories, an optional reference to an existing Client, and About copy and production credits. URL names use lowercase letters, numbers, and single hyphens; `motion`, `photo`, and `index` are reserved. Keep published URL names stable.
- **Images & films**: a required cover image, an optional **Cover video** upload, an ordered photo gallery with image descriptions, captions and photographer credits, and titled Vimeo/YouTube links. Images support crop/hotspot editing. Full films stay on their original streaming platforms.

The cover image's **Select → Project images** picker only shows the current project's cover and gallery, with duplicate assets shown once. It reads the current editor value, so draft gallery additions appear immediately without publishing. Upload a new cover directly, or add a photo to the project's gallery before choosing it. An empty project shows an empty picker rather than unrelated images. The native crop/hotspot editor and image description fields remain available; check the cover description after selecting a different photograph. Other image fields keep their normal asset browser.

For a moving Work-page cover, upload a compressed MP4 (H.264 recommended) or WebM under **Cover video (optional)**. Aim for a 5–15 second, 16:9 clip, up to 10 MB. The preview loops silently when near the viewport; hidden results and list view pause it. Visitors can pause all previews, and reduced-motion preferences show the still image instead. The required cover image remains the fallback for loading, blocked/failed playback, browsers without JavaScript, homepage cards, and project detail pages. Remove the optional video to return to a still-only cover. Publish, then use Website updates → Rebuild website. The change appears after deployment finishes. These small preview files use Sanity's file CDN without transcoding; keep longer films on Vimeo/YouTube.

Published projects generate `/work/<slug>/` through the shared Astro project template, with credits, full-size photo links, films, and previous/next navigation. The homepage and Work listing link to these local pages. The original `.html` paths generate static redirect documents to the current slug. `sourceUrl` is retained solely for imports and legacy redirects; the former numeric `sortOrder` is hidden and retained as a fallback. The homepage's **Selected work** references and ordering remain independent.

Content edits save as drafts and require publishing. Drag ordering saves immediately and updates published ordering without publishing other draft changes. Publishing and changes to published ordering now join the Website updates list. Open that panel and choose Rebuild website when ready; see [website updates](../documentation/publishing.md). The local Astro server displays published content on navigation/reload, not private drafts.

Ranks were initialized in the production dataset while retaining its 53-project sequence. To initialize missing ranks after another import, preview with `vp exec --filter @rock-productions/studio sanity exec scripts/seedProjectOrder.ts --with-user-token`; append `-- --apply` to apply. Existing ranks and document content are preserved; revisions guard the transaction. New Studio projects are ranked automatically. Avoid **Reset Order** for routine editing: it regenerates ordering rather than restoring the migration snapshot.

`imports/projects.json` captures all 53 entries from <https://rockproductionsmalta.com/work.html>, their detail-page copy, 598 gallery photos, and 33 video links. Source categories and order are preserved, including photo projects containing videos and the uncategorized Promo Reel. The two Coca-Cola campaigns and five Sports Illustrated entries remain separate. Image sources use original gallery links and page sharing images rather than the listing thumbnails; where the same cover appears in a gallery, its full-size gallery source is used. Fallback image descriptions identify the campaign and photo number; known photographer credits remain attached to the images. Client references use normalized exact names, with explicit source-name aliases for existing branded clients; unmatched projects remain unlinked rather than creating speculative clients.

Preview the import from the repository root:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importProjects.ts --with-user-token
```

Apply it:

```sh
vp exec --filter @rock-productions/studio sanity exec scripts/importProjects.ts --with-user-token -- --apply
```

The importer checks the project/dataset, validates source identities and media, downloads and verifies every pending image before uploading, and creates published projects together in one transaction. Verified downloads are cached under the system temporary directory with URL and SHA-256 metadata so interrupted imports can resume. Uploads retry temporary failures and reuse existing Sanity image assets by their SHA-1 content hashes. Assets retain original source provenance. Existing published records and drafts are matched by their hidden source URL and left untouched, including incomplete drafts; conflicting slugs or multiple document identities stop the import for review. The importer rechecks identities after uploads, verifies every created field, and checks uploaded asset dimensions. Re-running a completed import creates no additional projects. Published records are connected to the Astro homepage, portfolio, and project detail pages. Deploy the Studio after changing schemas so the hosted Projects editor is available.

## Contact details

The `contactDetails` document is registered with Sanity's first-class `document.singletons` API. The schema type, singleton definition, and fixed document ID are all `contactDetails`. It opens in a native Structure tool document pane, wrapped by `DocumentEditorLayout` for the Studio-only notice. Creation of additional contact documents and duplication are prevented by the registry; delete is also hidden for shared settings records.

The editor has three field groups:

- **Email & phone**: required enquiry email and main international phone number; optional second number.
- **Office address**: street address, town/city, postal code, and country. The address is optional.
- **Social media**: optional full HTTPS links for Instagram, Facebook, X (formerly Twitter), Pinterest profiles or boards, and TikTok. TikTok starts empty so the client can add a profile in future. Each input displays its matching brand SVG icon while retaining Sanity's native URL control, labels, validation, and focus handling. Brand artwork comes from [Simple Icons](https://github.com/simple-icons/simple-icons) (CC0).

The X and Pinterest starter links come from the previous website's [Incentives page](https://rockproductionsmalta.com/incentives.html), with the Twitter destination updated to `https://x.com/rockprodmalta`. Pinterest retains its Rock Productions Malta board link. To populate these two links in existing contact records, preview with `vp exec --filter @rock-productions/studio sanity exec scripts/importSocialLinks.ts --with-user-token`; append `-- --apply` to apply. The script updates only those two fields in existing drafts and published records, checks revisions to avoid concurrent edits, and verifies the saved values. If neither record exists, it creates the registered contact singleton with the current starter values. The Astro footer also includes X and Pinterest links, but does not yet fetch them from Sanity.

Starter values match the contact information currently hardcoded in `src/components/SiteFooter.astro`. They are singleton initial values, not a migration or data import: they apply when first editing a missing document and do not overwrite an existing record. No contact document is created or published automatically. Editing uses native autosaved drafts and validation; publishing stores the published version in Sanity only. The Astro website remains unchanged.

## Website settings

The `websiteSettings` singleton follows the same registry and native editor pattern. Its groups are:

- **Website identity**: website name, a shared website logo, short business description, and location line. The optional logo upload accepts SVG, PNG, JPEG, and WebP. Use complete artwork suitable for a dark background; it appears in the navigation bar and footer on every page, with its original proportions. The website name supplies the accessible image text. Leaving the logo empty or removing it restores the original Rock Productions logo. Publish Website settings, then choose Rebuild website in Website updates to apply a replacement.
- **Menus & footer**: copyright owner, an ordered main menu, and optional extra footer links. A menu item has visible link text and either a named home page section or a complete HTTP/HTTPS page URL. Only the selected destination is required. Social media profiles remain in Contact details.
- **Search & sharing**: required fallback title and description, plus an optional sharing image with hotspot/crop support and an image description required when an asset is present. Length guidance is a warning, allowing editorial judgment.

The `navigationLink` object is embedded in menu arrays; it is not a separate document. Starter values mirror the existing header, footer, and home page metadata. Sanity generates array item keys for the initial values. No logo or sharing image asset is populated automatically, and the starter footer menu is empty. The Astro navbar and footer read the published website logo at build time, falling back to the original SVG when no usable logo asset is set.

For additional editors, add document definitions to `schemaTypes/`, register them in `schemaTypes/index.ts`, and integrate Sanity's Structure tool for document editing, preserving navigation IDs or redirecting existing links. Use the first-class `document.singletons` registry for fixed pages and shared settings, and normal generated IDs for library items. Home page selections should reference library documents instead of duplicating content. Connect the Astro frontend in a separate step.

## Media library

[`sanity-plugin-media`](https://www.npmjs.com/package/sanity-plugin-media) adds a **Media** tab to the top menu and a **Media** option to image pickers. Use it to browse, search, tag, and organise uploaded images into folders. Tags and folders are Studio-only organisation: they are saved as `media.tag` and `media.folder` documents and never trigger Website updates. The website reads each image's description from the field where it is used, not from the asset's **Alt text** or **Title** in the Media tab, so editing those does not change the website. Sanity refuses to delete an image that a document still references, but check the plugin's usage view before deleting anything. See [image management research](../documentation/image-management-research.md) for the options considered.

The plugin is pinned to an exact version and patched (`patches/sanity-plugin-media@6.6.1.patch`, registered in `pnpm-workspace.yaml`) so the Folders panel is open by default; the plugin has no setting for this. To upgrade, change the version, recreate the patch with `vp pm patch sanity-plugin-media@<version>` and `vp pm patch-commit <dir>`, and remove the old patch entry. Installation fails if a patch no longer applies.

To tag every image used by one document type, or file those images in a top-level folder, preview with `vp exec --filter @rock-productions/studio sanity exec scripts/organiseAssets.ts --with-user-token -- --type=location --tag=Locations --folder=Locations`; append `--apply` to apply. Keep the `--name=value` form: `sanity exec` reorders space-separated arguments that share a value. Add `--each` to file each image in a subfolder named after its document and, with `--tag`, also tag it with that name, as used for `--type=project --tag=Projects --folder=Projects --each`. Repeated titles gain the document's format, or its URL name when the format is also shared, for example "Coca-Cola (coca-cola-2)". Drafts count as usage. The script reuses existing tags and folders with the same name, only ever adds tags, skips images already done, and leaves images that are already in a different folder, or that several documents share when filing per document, untouched and reported. It checks revisions, verifies the result, and backs up the affected images under `/tmp/rock-*-before.json`. Renaming a document later does not rename its tag or folder; rename those in the Media tab.

## Checking the shell

Run `vp run studio:check`, `vp test`, and `vp run studio:build`. For a browser review, use the existing server or run `vp run studio:dev` and open <http://localhost:3333> with a project member account. Check sidebar and shortcut links, nested Home page navigation, highlighting, and browser back/forward. Check the Clients list, its create action, and the `/website/clients` redirect. Check all field groups in the settings editors, their starter values, and the Studio-only notice. Open an existing menu item and check its text and selected destination without changing it. At narrow widths, the guide tools have a Website menu dialog; native editors use Sanity's back navigation and sidebar. Check that long forms and menu-item editors scroll without clipping. Guide destinations should remain previews. Avoid changing or publishing production content merely to test navigation.

Manage members and permissions at <https://www.sanity.io/manage/project/youin7wv>. Studio authenticates editors directly with Sanity. Never add API tokens to Studio configuration or client-side environment variables.

Hosted Studio automatic updates are enabled in `sanity.cli.ts`. To deploy changed schemas or configuration, run `vp run studio:deploy` again.
