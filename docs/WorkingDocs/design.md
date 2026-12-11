# Product Direction

This document records approved product decisions and open questions, not implementation claims. See [gameflow.md](gameflow.md) for source-confirmed behavior.

## Confirmed direction

- MySquashPlayer is a mobile-first, local-first, single-player Android squash career simulation.
- Design for portrait phones first. Use Expo, React Native, TypeScript, Expo Router, React Native Paper, Zustand, and Expo SQLite.
- Backend services, accounts, cloud sync, iOS, and web release are deferred without explicit approval.
- This project is early development and not live. Do not add save versions, migrations, legacy fallbacks, or compatibility layers. Incompatible or malformed data must fail visibly or be deliberately reset, not silently replaced while retained.
- The first playable slice is a fixed-skill competition loop: create one hero and an NPC field, enter or skip generated tournaments, simulate a single-elimination draw, follow rankings, and resume the local career. Technical, physical, and mental are the only player skills in this slice.
- Use a turn-based season and automatic NPC/tournament creation. Persist the current career locally. The approved starting rules and implementation scope are captured in the [initial game-loop plan](../../plans/initial-game-loop.md); numeric balance is provisional and subject to playtesting.
- Training, skill progression, subskills, fatigue, fitness, form, finances, tactics, and detailed match analytics are outside the first slice.

## Code ownership boundaries

- Organize gameplay by domain. Deterministic operations and queries own business logic, validation and state transitions; cross-domain coordination orders operations without owning their detailed rules.
- UI owns rendering, interaction, presentation formatting and presentation state. It consumes domain results and sends commands, not business calculations or validation.
- Zustand and application coordination own runtime state, commands and save lifecycle orchestration. Persistence adapters own serialization, stored-data validation and storage access. Domain operations do not access persistence or UI.
- Domain `*Constants.ts` files hold runtime catalogues, balance values and declarative configuration. `*Types.ts` files hold type declarations. `*Rules.ts` files, if used, contain declarative rule definitions only. None contains executable business operations, UI or persistence.

## Open design questions

Longer-term training, skill progression, financial systems, tactics, and other career mechanics remain open design questions. See [gameflow.md](gameflow.md) for what is currently implemented.
