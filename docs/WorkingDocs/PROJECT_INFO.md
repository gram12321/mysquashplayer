# Project Information

This page inventories the current checkout and supplementary commands. See the [documentation workflow](documentation-workflow.md) for ownership.

## Repository layout

| Area | Purpose |
|---|---|
| `app/` | Expo Router root layout and welcome route. |
| `package.json`, `pnpm-lock.yaml` | Dependencies, scripts, and locked dependency resolution. |
| `app.json`, `tsconfig.json`, `pnpm-workspace.yaml` | Expo, TypeScript, and pnpm configuration. |
| `docs/WorkingDocs/` | Project documentation and its workflow. |
| `skills/` | Local agent skills and supporting materials. |
| `AGENTS.md`, `CLAUDE.md` | Agent instructions and entry point. |

## Commands

See the [README](../../readme.md#development) for installation and startup. Run `pnpm typecheck` to check TypeScript without emitting files. There is currently no test suite or build workflow in the checkout. Product decisions belong in [design.md](design.md), and implemented gameplay in [gameflow.md](gameflow.md).
