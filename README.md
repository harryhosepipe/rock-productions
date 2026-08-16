# Base Astro

A small, reusable starting point for Astro websites. It includes strict TypeScript, a lean CUBE CSS foundation with fluid Utopia scales, and Vite+ for formatting, linting, type checking, and tests.

## Start a new project

Use the **Use this template** button on GitHub, create a new repository, and then clone that new repository:

```sh
git clone https://github.com/YOUR-NAME/YOUR-PROJECT.git
cd YOUR-PROJECT
vp install
```

Before starting work, replace the starter details:

- Change `name` in `package.json`.
- Replace the title and example content in `src/pages/index.astro`.
- Replace the favicons in `public`.
- Rewrite this README for the new project.

## Requirements

- Node.js 22.12 or newer
- pnpm 11.22 (managed automatically by Vite+)

## Commands

| Command              | Purpose                              |
| -------------------- | ------------------------------------ |
| `vp install`         | Install the project's packages       |
| `vp run dev`         | Start the local development server   |
| `vp run lint:styles` | Check CSS and Astro style blocks     |
| `vp run validate`    | Run every project health check       |
| `vp run build`       | Create a production build            |
| `vp run preview`     | Preview the production build locally |

Run `vp run validate` before committing. It checks formatting, JavaScript, TypeScript, Astro files, CSS, tests, and the production build. The test step succeeds when a new project does not have tests yet.

## Project structure

```text
public/            Files served without processing, such as favicons
src/assets/        Images and other assets processed by Astro
src/components/    Reusable interface pieces
src/layouts/       Shared page shells
src/lib/           Shared helpers and application logic
src/pages/         Website routes
src/styles/        Global tokens, styles, and compositions
```

## Further reading

See the [Astro documentation](https://docs.astro.build) and [Vite+ documentation](https://viteplus.dev/guide/).
