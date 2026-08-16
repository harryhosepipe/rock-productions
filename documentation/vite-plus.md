# Using Vite+, the Unified Toolchain for the Web

This project uses Vite+, a unified toolchain built on Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in the global `vp` CLI.

Vite+ is distinct from Vite. Use `vp dev` and `vp build` to invoke Vite. Run `vp help` for available commands or `vp <command> --help` for command-specific help.

Documentation is available locally at `node_modules/vite-plus/docs` and online at <https://viteplus.dev/guide/>.

## Built-in Commands vs. Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task.

Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, then use `vp run <name>` when the project defines the relevant script or task.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+ release. Add a tool name to inspect part of the graph, such as `vp toolchain vite`.

Use `vp toolchain --global` to ignore the local `vite-plus` package. Use `vp why <package>` to inspect the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before starting work.
- [ ] Run `vp check` and `vp test` to format, lint, type-check, and test changes.
- [ ] Check `vite.config.ts` and `package.json` for additional validation tasks or scripts, and run them with `vp run <name>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.
