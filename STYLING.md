# Styling: CUBE CSS and progressive enhancement

Apply this rule whenever creating or changing styles, layout, visual components, or markup/classes that affect presentation, including Astro `<style>` blocks and inline styles.

Follow [Andy Bell's CUBE CSS](https://cube.fyi/) and its [progressive enhancement principles](https://cube.fyi/principles.html). Progressively refine semantic HTML through global defaults, Composition, Utility, Block, and Exception. These are responsibilities and an authoring process, not a requirement to introduce CSS `@layer` declarations or a framework.

## Before styling

- Inspect `src/styles/reset.css`, `src/styles/global.css`, `postcss.config.mjs`, and the affected components. Reuse existing tokens and patterns before adding rules.
- Preserve the minimal Astro + PostCSS + `postcss-utopia` setup. Do not add a styling framework, utility generator, preprocessor, or parallel token system unless the user requests it.
- Keep the existing files and organization until actual reuse or complexity warrants splitting them. Do not scaffold empty CUBE directories or unused helpers.

## Refine in this order

1. **Semantic HTML and global defaults.** Start with meaningful elements and a usable document flow. Put shared typography, colors, element defaults, and design tokens in `src/styles/global.css`; let the cascade and inheritance do the shared work. Keep `reset.css` concerned with baseline browser normalization.
2. **Composition.** Reuse `.wrapper` and `.flow` for containment and vertical rhythm. Add reusable layout primitives only when needed. Compositions own layout, spacing relationships, and flow, not component colors or decoration. Prefer intrinsic grid/flex layouts that respond to available space; use content-driven breakpoints only when the layout needs them.
3. **Utility.** Use small helpers with one responsibility (one property or a cohesive group, such as visually hidden content). Use existing design tokens and add only helpers that are needed. Do not rebuild every component as a long list of atomic classes.
4. **Block.** Add only the remaining styles specific to the component, inheriting the earlier foundations. Astro scoped styles are appropriate here; keep reusable compositions and utilities global. Keep blocks focused and small, and extract shared behavior when it actually repeats. Do not redeclare inherited typography, tokens, or layout primitives in each component.
5. **Exception.** Express a deliberate variation with a narrowly scoped attribute selector, such as `.card[data-variant="featured"]`. Change only what differs from the base block. Use native state or accurate ARIA attributes when they already describe the state; do not add ARIA solely as a styling hook.

## Tokens and the cascade

- Use the existing `--step-*` scale for type, `--space-*` scale and space pairs for spacing, and semantic color/font/layout properties for their intended roles.
- Define new fluid values centrally in `src/styles/global.css` with `utopia.clamp(...)` only when the existing scale cannot express the design. Keep the viewport range in `postcss.config.mjs`; do not scatter hand-written fluid scales or duplicate tokens across components.
- Configure compositions with their custom properties, such as `--flow-space`, `--gutter`, and `--wrapper-max-width`, rather than copying their declarations.
- Avoid arbitrary type/spacing/color values where an existing token fits. Intrinsic values (`auto`, percentages, `min-content`, etc.) and justified details such as a `1px` border do not need artificial tokens.
- Keep selectors low in specificity. Avoid IDs for styling, deep nesting, and escalating overrides. Use `!important` only for a deliberate utility or accessibility override with a clear reason, never to patch a specificity conflict.

## Resilience and verification

- Keep core content and controls usable without JavaScript. Enhance with modern CSS; provide a usable fallback where unsupported features would otherwise break the experience, using `@supports` when necessary.
- Preserve keyboard focus visibility, readable contrast, text resizing, and reduced-motion preferences. Avoid fixed heights on text containers and layout choices that depend on a single content length or viewport.
- For styling changes, check narrow and wide layouts, intermediate widths, long content, and text zoom for clipping or unintended horizontal scrolling. Check keyboard focus and reduced motion when affected.
- Follow [the Vite+ project instructions](documentation/vite-plus.md) before running checks. Run `vp run lint:styles` for CSS changes and the relevant project validation for the affected code. Linting does not replace visual or accessibility checks; report any checks that could not be performed.
- Before finishing, review whether new rules belong at a broader level, reuse the available tokens, and leave blocks with only their specific refinements.

References: [Composition](https://cube.fyi/composition.html), [Utility](https://cube.fyi/utility.html), [Block](https://cube.fyi/block.html), [Exception](https://cube.fyi/exception.html).
