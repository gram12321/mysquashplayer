# MySquashPlayer

MySquashPlayer is a mobile-first, local-first, single-player Android game about building a career as a professional squash player.

## Game direction

Create a player, choose tournaments on a generated tour, follow qualifying and knockout draws, and compete for ranking points and prize money. Skills are fixed while energy, match form and morale change through play and recovery. The initial economy covers entry fees and prizes; training and skill progression remain future design topics. See [gameflow.md](docs/WorkingDocs/gameflow.md) for implemented rules and [design.md](docs/WorkingDocs/design.md) for product direction.

## Development

The approved technology stack and project conventions are described in [AGENTS.md](AGENTS.md).

Install dependencies and start Expo with pnpm:

```sh
pnpm install
pnpm start
```

Open the app on Android using the Expo development server and a compatible Expo Go installation, or run `pnpm android` with an Android device or emulator configured. Additional project commands and layout are listed in [PROJECT_INFO.md](docs/WorkingDocs/PROJECT_INFO.md).

Run `pnpm test` for the focused game and persistence tests, and `pnpm typecheck` for the TypeScript check. The storage tests use a SQLite API stub; an Android device or emulator is required to verify native behavior.

## Documentation

Start repository work with [AGENTS.md](AGENTS.md) and the [project router](skills/mobilegamedev-gram/SKILL.md). The [documentation workflow](docs/WorkingDocs/documentation-workflow.md) describes document ownership, and [PROJECT_INFO.md](docs/WorkingDocs/PROJECT_INFO.md) provides the repository inventory and supplementary commands.
