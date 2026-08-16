## Git

Never commit or push changes unless the user explicitly instructs you to do so. After making changes, leave them uncommitted so the user can review the diff.

## Development

When starting the dev server, use background mode:
always check to see if a dev server is running already that you can use.

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Vite+

Before installing dependencies or running development, build, check, or test commands, read and follow [the Vite+ project instructions](documentation/vite-plus.md). Check `package.json` and `vite.config.ts` first so you use the correct `vp` built-in command or `vp run <name>` script.
