## Git

Never commit or push changes unless the user explicitly instructs you to do so. After making changes, leave them uncommitted so the user can review the diff.

## Development

When starting the dev server, use background mode:
always check to see if a dev server is running already that you can use.

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Styling

Before creating or changing styles, layout, visual components, or markup/classes that affect presentation (including Astro `<style>` blocks and inline styles), read and follow [STYLING.md](STYLING.md). It defines the required CUBE CSS, progressive enhancement, and PostCSS/Utopia conventions.

## Images

- Render every site image through Astro's `Image` component imported from `astro:assets`; use `Picture` from the same module when multiple formats or art direction are needed. Do not author raw `<img>` or `<picture>` tags, or use CSS backgrounds for image content.
- Keep local raster images in `src/assets/images/` and import them so Astro can read their metadata and optimize them. Pass imported `ImageMetadata` through reusable component props instead of public URL strings.
- Supply meaningful `alt` text, or `alt=""` for decorative images. Preserve the intended aspect ratio, crop, blending, and responsive layout; use `widths`/`sizes` where appropriate. Load the hero eagerly with high fetch priority; lazy-load below-the-fold photography. Animated logo strips may load eagerly to avoid blank items during movement.
- SVGs must also render through `Image`. Preserve original artwork and dimensions; SVGs requiring stable public URLs may remain in `public/` with explicit width and height. Favicons and other document metadata remain normal `<link>`/`<meta>` references, not rendered image components.
- After image changes, run project validation and verify desktop/mobile rendering and that every image loads successfully.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)

## Vite+

Before installing dependencies or running development, build, check, or test commands, read and follow [the Vite+ project instructions](documentation/vite-plus.md). Check `package.json` and `vite.config.ts` first so you use the correct `vp` built-in command or `vp run <name>` script.
